create or replace function public.meal_with_places(action text,event_token text,participant_token text,payload jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb; eid uuid; gid text:=nullif(payload->>'googleId','');
begin
 if gid is not null and gid !~ '^[A-Za-z0-9_-]{1,255}$' then return '{"error":"invalid_details"}'; end if;
 -- The authenticated read locks this meal until the suggestion commits.
 -- Keep any existing duplicate rows so we never invalidate stored ballots.
 if action='suggest' and gid is not null then
  result:=public.forkcast_event('get',event_token,participant_token,'{}');
  if result->>'you' is null or result ? 'error' then return result; end if;
  if exists(select from forkcast_private.places
            where event_id=(result->>'id')::uuid and google_id=gid) then
   return jsonb_build_object('error','duplicate_place');
  end if;
 end if;
 result:=public.forkcast_event(action,event_token,participant_token,payload-'googleId');
 if result->>'you' is null or result ? 'error' then return result; end if;
 eid:=(result->>'id')::uuid;
 if action='suggest' and gid is not null then
  update forkcast_private.places set google_id=gid where event_id=eid and name=btrim(regexp_replace(payload->>'name','[[:space:]]+',' ','g'));
 elsif action='update' then
  update forkcast_private.events set google_id=case when coalesce(confirmed_restaurant,'')<>'' then gid end where id=eid;
 end if;
 return result || jsonb_build_object('googleId',(select google_id from forkcast_private.events where id=eid),
  'lookupEnabled',exists(select from forkcast_private.lookup_control where singleton and not paused),
  'places',(result->'places')||jsonb_build_object('links',coalesce(
   (select jsonb_object_agg(id,google_id) from forkcast_private.places where event_id=eid and google_id is not null),'{}'::jsonb)));
end $$;
