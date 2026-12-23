create table forkcast_private.scan_invites(
 invite_id uuid primary key default gen_random_uuid(),
 issuer uuid not null references forkcast_private.scan_devices(device_id) on delete cascade,
 digest text not null unique,
 label text not null check(length(label) between 1 and 48),
 kind text not null check(kind in ('guest','trusted')),
 expires timestamptz not null default now()+interval '15 minutes'
);
alter table forkcast_private.scan_invites enable row level security;
revoke all on forkcast_private.scan_invites from public,anon,authenticated;
grant select,insert,delete on forkcast_private.scan_invites to service_role;

create function public.scan_access(device_token text, command text, args jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 fingerprint text;
 ticket forkcast_private.scan_invites%rowtype;
 board jsonb;
 code text;
begin
 if device_token is null or device_token !~ '^[a-f0-9]{64}$' then return null; end if;
 fingerprint:=encode(extensions.digest(device_token,'sha256'),'hex');
 perform pg_advisory_xact_lock(47051234);
 if command='redeem' then
  select i.* into ticket from forkcast_private.scan_invites i
   join forkcast_private.scan_devices d on d.device_id=i.issuer
   where d.kind='owner' and not d.revoked and i.expires>clock_timestamp()
    and i.digest=encode(extensions.digest(args->>'code','sha256'),'hex');
  if not found then return null; end if;
  insert into forkcast_private.scan_devices(approval_id,label,kind,remaining,until_at)
   values(fingerprint,ticket.label,ticket.kind,case when ticket.kind='guest' then 10 else 0 end,
    case when ticket.kind='guest' then now()+interval '7 days' else 'infinity'::timestamptz end)
   on conflict(approval_id) do update set label=excluded.label,kind=excluded.kind,
    remaining=excluded.remaining,until_at=excluded.until_at
    where scan_devices.kind='guest' and not scan_devices.revoked;
  if not found then return null; end if;
  delete from forkcast_private.scan_invites where invite_id=ticket.invite_id;
  return jsonb_build_object('kind',ticket.kind);
 end if;
 board:=public.manage_scans(device_token,case when command in ('invite','cancel') then 'dashboard' else command end,args);
 if board is null then return null; end if;
 delete from forkcast_private.scan_invites where expires<=now() or issuer in
  (select device_id from forkcast_private.scan_devices where revoked);
 if command='invite' then
  if (select count(*) from forkcast_private.scan_invites)>=20 or
   (args->>'kind') not in ('trusted','guest') then return null; end if;
  code:=encode(extensions.gen_random_bytes(32),'hex');
  insert into forkcast_private.scan_invites(issuer,digest,label,kind)
   values((board#>>'{devices,0,id}')::uuid,encode(extensions.digest(code,'sha256'),'hex'),
   btrim(args->>'label'),args->>'kind');
  board:=board||jsonb_build_object('code',code);
 elsif command='cancel' then
  delete from forkcast_private.scan_invites where invite_id=(args->>'id')::uuid;
  if not found then return null; end if;
 end if;
 return board||jsonb_build_object('pending',coalesce((select jsonb_agg(jsonb_build_object(
 'id',invite_id,'name',label,'kind',kind,'expires',expires) order by expires) from forkcast_private.scan_invites),'[]'::jsonb));
end $$;
revoke all on function public.scan_access(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.scan_access(text,text,jsonb) to service_role;
