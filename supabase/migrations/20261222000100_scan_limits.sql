-- Operator-managed grants for one participant in one meal.
create table forkcast_private.scan_grants(
 actor uuid primary key references forkcast_private.participants(id) on delete cascade,
 until_at timestamptz not null, remaining integer not null check(remaining between 0 and 20)
);
-- No event IDs or image content. Reservations survive event deletion.
create table forkcast_private.scan_usage(
 request_id uuid primary key, started timestamptz not null default now(),
 finished boolean not null default false, micros integer not null default 10000 check(micros between 0 and 10000)
);
alter table forkcast_private.scan_grants enable row level security;
alter table forkcast_private.scan_usage enable row level security;
revoke all on forkcast_private.scan_grants,forkcast_private.scan_usage from public,anon,authenticated;
grant select,update on forkcast_private.scan_grants to service_role;
grant select,insert,update on forkcast_private.scan_usage to service_role;

create function public.reserve_scan(actor_id uuid, request_id uuid) returns boolean
language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(47051234);
 if exists(select from forkcast_private.scan_usage s where s.request_id=$2 or
    (not finished and started>now()-interval '2 minutes')) or
    (select coalesce(sum(micros),0) from forkcast_private.scan_usage where started>=now()-interval '24 hours')>90000 or
    (select coalesce(sum(micros),0) from forkcast_private.scan_usage where started>=now()-interval '31 days')>990000
 then return false; end if;
 update forkcast_private.scan_grants g set remaining=remaining-1
 from forkcast_private.participants p join forkcast_private.events e on p.event_id=e.id
 where g.actor=actor_id and p.id=g.actor and e.expires_at>now() and g.until_at>now() and g.remaining>0
 and not exists(select from forkcast_private.receipts r where r.event_id=e.id);
 if not found then return false; end if;
 insert into forkcast_private.scan_usage(request_id) values($2);
 return true;
end $$;
create function public.settle_scan(scan_id uuid, cost_micros integer) returns void
language sql security invoker set search_path='' as $$
 update forkcast_private.scan_usage set finished=true,micros=cost_micros where request_id=scan_id and not finished;
$$;
revoke all on function public.reserve_scan(uuid,uuid),public.settle_scan(uuid,integer) from public,anon,authenticated;
grant execute on function public.reserve_scan(uuid,uuid),public.settle_scan(uuid,integer) to service_role;

-- Non-spending preflight. Recheck under the reservation lock on dispatch.
create function public.scan_allowed(actor_id uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select from forkcast_private.scan_grants g where g.actor=actor_id
  and g.until_at>now() and g.remaining>0);
$$;
revoke all on function public.scan_allowed(uuid) from public,anon,authenticated;
grant execute on function public.scan_allowed(uuid) to service_role;
