-- Existing grants remain time- and count-limited. Only the operator can
-- bootstrap ownership without an already authorized device.
alter table forkcast_private.scan_devices
 add column device_id uuid not null unique default gen_random_uuid(),
 add column label text not null default 'Existing browser' check(length(label) between 1 and 48),
 add column kind text not null default 'guest' check(kind in ('owner','trusted','guest')),
 add column revoked boolean not null default false;
alter table forkcast_private.scan_usage add column device_id uuid;
create table forkcast_private.scan_control(
 singleton boolean primary key default true check(singleton), paused boolean not null default false
);
insert into forkcast_private.scan_control default values;
alter table forkcast_private.scan_control enable row level security;
revoke all on forkcast_private.scan_control from public,anon,authenticated;
grant select,update on forkcast_private.scan_control to service_role;
grant insert on forkcast_private.scan_devices to service_role;

create function public.manage_scans(device_token text, command text, args jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 me uuid;
 target uuid;
 label_in text:=btrim(args->>'label');
 digest_in text:=args->>'approval';
begin
 if device_token is null or device_token !~ '^[a-f0-9]{64}$' then return null; end if;
 perform pg_advisory_xact_lock(47051234);
 select device_id into me from forkcast_private.scan_devices where
  approval_id=encode(extensions.digest(device_token,'sha256'),'hex') and kind='owner' and not revoked;
 if me is null then return null; end if;
 if command='owner' then
  if digest_in is null or digest_in !~ '^[a-f0-9]{64}$' or
    label_in is null or length(label_in) not between 1 and 48 then return null; end if;
  insert into forkcast_private.scan_devices(approval_id,until_at,remaining,label,kind)
   values(digest_in,'infinity',0,label_in,'owner')
   on conflict(approval_id) do update set kind='owner',label=excluded.label,until_at='infinity',remaining=0
   where scan_devices.kind<>'owner' and not scan_devices.revoked;
  if not found then return null; end if;
 elsif command='revoke' then
  target:=(args->>'id')::uuid;
  update forkcast_private.scan_devices set revoked=true,remaining=0,until_at=now()
   where device_id=target and device_id<>me and not revoked;
  if not found then return null; end if;
 elsif command='pause' and jsonb_typeof(args->'paused')='boolean' then
  update forkcast_private.scan_control set paused=(args->>'paused')::boolean where singleton;
 elsif command is distinct from 'dashboard' then return null;
 end if;
 return jsonb_build_object(
  'paused',(select paused from forkcast_private.scan_control),
  'day',(select coalesce(sum(micros),0) from forkcast_private.scan_usage where started>=now()-interval '24 hours'),
  'month',(select coalesce(sum(micros),0) from forkcast_private.scan_usage where started>=now()-interval '31 days'),
  'devices',(select jsonb_agg(jsonb_build_object('id',d.device_id,'name',d.label,'kind',d.kind,
   'current',d.device_id=me,'expires',case when d.kind='guest' then d.until_at end,
   'remaining',case when d.kind='guest' then d.remaining end,
   'uses',(select count(*) from forkcast_private.scan_usage u where u.device_id=d.device_id and started>=now()-interval '31 days')
   ) order by d.device_id=me desc,d.label) from forkcast_private.scan_devices d where not d.revoked)
 );
end $$;
revoke all on function public.manage_scans(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.manage_scans(text,text,jsonb) to service_role;
create or replace function public.authorize_scan(actor_id uuid, device_token text, scan_id uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
declare
 approval_hash text;
 meal_id uuid;
 browser forkcast_private.scan_devices%rowtype;
begin
 if device_token ~ '^[0-9a-f]{64}$' then
  approval_hash:=encode(extensions.digest(device_token,'sha256'),'hex');
 end if;
 if scan_id is not null then perform pg_advisory_xact_lock(47051234); end if;
 select e.id into meal_id from forkcast_private.events e
 join forkcast_private.participants p on p.event_id=e.id
 where p.id=actor_id and e.expires_at>now() for update of e;
 if not found or exists(select from forkcast_private.receipts where event_id=meal_id and owner_id<>actor_id)
 then return false; end if;

 if (select paused from forkcast_private.scan_control) is distinct from false then return false; end if;
 select * into browser from forkcast_private.scan_devices where approval_id=approval_hash;
 if browser.revoked then return false; end if;
 if scan_id is null then
  return public.scan_allowed(actor_id) or coalesce(browser.kind in ('owner','trusted')
   or (browser.until_at>now() and browser.remaining>0),false);
 end if;
 if exists(select from forkcast_private.scan_usage where request_id=scan_id or
    (not finished and started>now()-interval '2 minutes')) or
    (select coalesce(sum(micros),0) from forkcast_private.scan_usage where started>=now()-interval '24 hours')>90000 or
    (select coalesce(sum(micros),0) from forkcast_private.scan_usage where started>=now()-interval '31 days')>990000
 then return false; end if;
 update forkcast_private.scan_grants set remaining=remaining-1
 where actor=actor_id and until_at>now() and remaining>0;
 if not found and coalesce(browser.kind,'guest')='guest' then
  update forkcast_private.scan_devices set remaining=remaining-1
  where approval_id=approval_hash and not revoked and until_at>now() and remaining>0;
  if not found then return false; end if;
 end if;
 insert into forkcast_private.scan_usage(request_id,device_id) values(scan_id,browser.device_id);
 return true;
end $$;
revoke all on function public.authorize_scan(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.authorize_scan(uuid,text,uuid) to service_role;
