-- Only the user-supplied label and a Google place ID persist.
alter table forkcast_private.events add column google_id text;
alter table forkcast_private.places add column google_id text;
grant update(google_id) on forkcast_private.places to service_role;

create table forkcast_private.lookup_control (
 singleton boolean primary key default true check(singleton),
 paused boolean not null default true
);
insert into forkcast_private.lookup_control default values;
create table forkcast_private.lookup_usage (started timestamptz not null);
alter table forkcast_private.lookup_control enable row level security;
alter table forkcast_private.lookup_usage enable row level security;
revoke all on forkcast_private.lookup_control,forkcast_private.lookup_usage from public,anon,authenticated;
grant select,update on forkcast_private.lookup_control to service_role;
grant select,insert,delete on forkcast_private.lookup_usage to service_role;

create function public.lookup_control(device_token text, pause_value boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(47051234);
 if not exists(select from forkcast_private.scan_devices where
   approval_id=encode(extensions.digest(device_token,'sha256'),'hex') and kind='owner' and not revoked)
 then return null; end if;
 if pause_value is not null then
  update forkcast_private.lookup_control set paused=pause_value where singleton;
 end if;
 return jsonb_build_object('paused',(select paused from forkcast_private.lookup_control where singleton),
  'used',(select count(*) from forkcast_private.lookup_usage where started>now()-interval '31 days'));
end $$;

create function public.reserve_lookup()
returns boolean language plpgsql security invoker set search_path='' as $$
declare t timestamptz;
begin
 if not exists(select from forkcast_private.lookup_control where singleton and not paused for update)
 then return false; end if;
 t:=clock_timestamp();
 delete from forkcast_private.lookup_usage where started<=t-interval '31 days';
 if (select count(*) from forkcast_private.lookup_usage)>=3000 or
    (select count(*) from forkcast_private.lookup_usage where started>t-interval '1 day')>=200 or
    (select count(*) from forkcast_private.lookup_usage where started>t-interval '1 minute')>=30
 then return false; end if;
 insert into forkcast_private.lookup_usage values(t);
 return true;
end $$;

create function public.meal_with_places(action text,event_token text,participant_token text,payload jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb; eid uuid; gid text:=nullif(payload->>'googleId','');
begin
 if gid is not null and gid !~ '^[A-Za-z0-9_-]{1,255}$' then return '{"error":"invalid_details"}'; end if;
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
revoke all on function public.meal_with_places(text,text,text,jsonb), public.reserve_lookup(), public.lookup_control(text,boolean) from public,anon,authenticated;
grant execute on function public.meal_with_places(text,text,text,jsonb), public.reserve_lookup(), public.lookup_control(text,boolean) to service_role;
