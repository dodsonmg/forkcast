-- Operator installs only the SHA-256 approval ID. The browser keeps the secret.
create table forkcast_private.scan_devices(
 approval_id text primary key check(approval_id ~ '^[0-9a-f]{64}$'),
 until_at timestamptz not null,
 remaining integer not null check(remaining between 0 and 20)
);
alter table forkcast_private.scan_devices enable row level security;
revoke all on forkcast_private.scan_devices from public,anon,authenticated;
grant select,update on forkcast_private.scan_devices to service_role;

-- Null scan_id is a read-only preflight. Both paths require a live participant.
-- Keep the legacy RPCs during rollout and share their lock and spend ledger.
create function public.authorize_scan(actor_id uuid, device_token text, scan_id uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
declare
 device_id text;
 meal_id uuid;
begin
 if device_token ~ '^[0-9a-f]{64}$' then
  device_id:=encode(extensions.digest(device_token,'sha256'),'hex');
 end if;
 if scan_id is not null then perform pg_advisory_xact_lock(47051234); end if;
 select e.id into meal_id from forkcast_private.events e
 join forkcast_private.participants p on p.event_id=e.id
 where p.id=actor_id and e.expires_at>now() for update of e;
 if not found or exists(select from forkcast_private.receipts where event_id=meal_id and owner_id<>actor_id)
 then return false; end if;

 if scan_id is null then
  return public.scan_allowed(actor_id) or exists(select from forkcast_private.scan_devices
    where approval_id=device_id and until_at>now() and remaining>0);
 end if;
 if exists(select from forkcast_private.scan_usage where request_id=scan_id or
    (not finished and started>now()-interval '2 minutes')) or
    (select coalesce(sum(micros),0) from forkcast_private.scan_usage where started>=now()-interval '24 hours')>90000 or
    (select coalesce(sum(micros),0) from forkcast_private.scan_usage where started>=now()-interval '31 days')>990000
 then return false; end if;
 update forkcast_private.scan_grants set remaining=remaining-1
 where actor=actor_id and until_at>now() and remaining>0;
 if not found then
  update forkcast_private.scan_devices set remaining=remaining-1
  where approval_id=device_id and until_at>now() and remaining>0;
  if not found then return false; end if;
 end if;
 insert into forkcast_private.scan_usage(request_id) values(scan_id);
 return true;
end $$;
revoke all on function public.authorize_scan(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.authorize_scan(uuid,text,uuid) to service_role;
