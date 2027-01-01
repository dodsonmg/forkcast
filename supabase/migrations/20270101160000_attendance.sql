alter table forkcast_private.participants add column party_size smallint
 check (party_size between 0 and 99);

create function public.meal_with_attendance(action text,event_token text,participant_token text,payload jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb; eid uuid;
begin
 if action='rsvp' then
  if jsonb_typeof(payload->'size') is distinct from 'number'
     or payload-'size' <> '{}'::jsonb or payload->>'size' !~ '^[0-9]{1,2}$' then
   return '{"error":"invalid_request"}';
  end if;
  -- Authenticate and lock the meal before using the server's participant ID.
  result:=public.meal_with_places('get',event_token,participant_token,'{}');
 else
  result:=public.meal_with_places(action,event_token,participant_token,payload);
 end if;
 if result->>'you' is null or result ? 'error' then return result; end if;
 eid:=(result->>'id')::uuid;
 if action='rsvp' then
  update forkcast_private.participants set party_size=(payload->>'size')::smallint
   where event_id=eid and id=(result->>'you')::uuid;
 end if;
 return result || jsonb_build_object('participants',(
  select jsonb_agg(jsonb_build_object('id',id,'name',display_name,'partySize',party_size)
                   order by created_at,id)
  from forkcast_private.participants where event_id=eid));
end $$;
revoke all on function public.meal_with_attendance(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.meal_with_attendance(text,text,text,jsonb) to service_role;
