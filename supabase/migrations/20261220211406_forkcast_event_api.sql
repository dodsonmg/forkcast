grant usage on schema forkcast_private to service_role;
grant select,insert,update,delete on forkcast_private.events,forkcast_private.participants to service_role;
create function public.forkcast_event(action text, event_token text, participant_token text, payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare e forkcast_private.events%rowtype; u forkcast_private.participants%rowtype; d date; n text; v integer;
begin
 if event_token is null or event_token !~ '^[a-f0-9]{64}$' or participant_token is null or participant_token !~ '^[a-f0-9]{64}$' then return jsonb_build_object('error','invalid_token'); end if;
 if action='create' then
  n:=trim(payload->>'name'); if n is null or length(n) not between 1 and 80 then return jsonb_build_object('error','invalid_name'); end if;
  insert into forkcast_private.events(access_hash,name) values(extensions.digest(event_token,'sha256'),n) on conflict(access_hash) do nothing;
 end if;
 select * into e from forkcast_private.events where access_hash=extensions.digest(event_token,'sha256') and expires_at>now() for update;
 if not found then return jsonb_build_object('error','not_found'); end if;
 select * into u from forkcast_private.participants where event_id=e.id and token_hash=extensions.digest(participant_token,'sha256');
 if action in ('create','join') and u.id is null then
  n:=trim(payload->>'display_name'); if n is null or length(n) not between 1 and 60 then return jsonb_build_object('error','invalid_name'); end if;
  if (select count(*) from forkcast_private.participants where event_id=e.id)>=30 then return jsonb_build_object('error','meal_full'); end if;
  insert into forkcast_private.participants(event_id,token_hash,display_name) values(e.id,extensions.digest(participant_token,'sha256'),n) returning * into u;
 end if;
 if u.id is null then return jsonb_build_object('error','unauthorized'); end if;
 if action='close' then delete from forkcast_private.events where id=e.id; return jsonb_build_object('closed',true); end if;
 if action='update' then
  v:=(payload->>'version')::integer;
  if v is distinct from e.version then return jsonb_build_object('error','conflict'); end if;
  n:=trim(payload->>'name'); d:=nullif(payload->>'date','')::date;
  if n is null or length(n) not between 1 and 80 or length(coalesce(payload->>'place',''))>100 or (d is not null and (d<current_date-29 or d>current_date+730)) then return jsonb_build_object('error','invalid_details'); end if;
  update forkcast_private.events set name=n,confirmed_date=d,confirmed_restaurant=nullif(trim(payload->>'place'),''),expires_at=case when d is null then created_at+interval '30 days' else (d+30)::timestamp at time zone 'UTC' end,version=version+1 where id=e.id returning * into e;
 elsif action not in ('create','join','get') then return jsonb_build_object('error','invalid_action'); end if;
 return jsonb_build_object('id',e.id,'name',e.name,'date',coalesce(e.confirmed_date::text,''),'place',coalesce(e.confirmed_restaurant,''),'version',e.version,'expires_at',e.expires_at,'you',u.id,'participants',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',display_name) order by created_at,id),'[]'::jsonb) from forkcast_private.participants where event_id=e.id));
end $$;
revoke all on function public.forkcast_event(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.forkcast_event(text,text,text,jsonb) to service_role;
