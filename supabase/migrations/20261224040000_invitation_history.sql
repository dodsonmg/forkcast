-- Store outcomes, never link secrets. Older redemptions cannot be reconstructed.
create table forkcast_private.invitation_history(
 invite_id uuid primary key,
 issuer uuid not null references forkcast_private.scan_devices(device_id) on delete cascade,
 label text not null,
 kind text not null,
 outcome text not null check(outcome in ('accepted','expired','canceled')),
 resolved timestamptz not null,
 recipient uuid references forkcast_private.scan_devices(device_id) on delete set null
);
alter table forkcast_private.invitation_history enable row level security;
revoke all on forkcast_private.invitation_history from public,anon,authenticated;
grant select,insert on forkcast_private.invitation_history to service_role;
grant update(label) on forkcast_private.scan_invites to service_role;

select cron.schedule('forkcast-expire-invitations','35 * * * *',$job$
 select pg_advisory_xact_lock(47051234);
 delete from forkcast_private.invitation_history where resolved<=now()-interval '31 days';
 delete from forkcast_private.scan_invites where expires<=now()-interval '31 days';
$job$);

create or replace function public.scan_access(device_token text, command text, args jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 recipient_id uuid;
 new_label text:=btrim(args->>'label');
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
    where scan_devices.kind='guest' and not scan_devices.revoked returning device_id into recipient_id;
  if not found then return null; end if;
  insert into forkcast_private.invitation_history
   values(ticket.invite_id,ticket.issuer,ticket.label,ticket.kind,'accepted',clock_timestamp(),recipient_id);
  delete from forkcast_private.scan_invites where invite_id=ticket.invite_id;
  return jsonb_build_object('kind',ticket.kind);
 end if;
 board:=public.manage_scans(device_token,case when command in ('invite','cancel','renameDevice','renameInvite') then 'dashboard' else command end,args);
 if board is null then return null; end if;
 -- Resolve expiration and issuer revocation under the same lock as redemption.
 with removed as (
  delete from forkcast_private.scan_invites where expires<=now() or issuer in
   (select device_id from forkcast_private.scan_devices where revoked)
  returning *
 )
 insert into forkcast_private.invitation_history
 select invite_id,issuer,label,kind,case when expires<=now() then 'expired' else 'canceled' end,
  least(expires,now()),null from removed where expires>now()-interval '31 days';

 if command in ('renameDevice','renameInvite') then
  if new_label is null or length(new_label) not between 1 and 48 or new_label ~ '[[:cntrl:]]' then return null; end if;
  if command='renameDevice' then
   update forkcast_private.scan_devices set label=new_label
    where device_id=(args->>'id')::uuid and not revoked;
   if not found then return null; end if;
   board:=public.manage_scans(device_token,'dashboard','{}');
  else
   update forkcast_private.scan_invites set label=new_label
    where invite_id=(args->>'id')::uuid and expires>clock_timestamp();
   if not found then return null; end if;
  end if;
 end if;
 if command='invite' then
  if (select count(*) from forkcast_private.scan_invites)>=20 or
   (args->>'kind') not in ('trusted','guest') then return null; end if;
  code:=encode(extensions.gen_random_bytes(32),'hex');
  insert into forkcast_private.scan_invites(issuer,digest,label,kind)
   values((board#>>'{devices,0,id}')::uuid,encode(extensions.digest(code,'sha256'),'hex'),
   btrim(args->>'label'),args->>'kind');
  board:=board||jsonb_build_object('code',code);
 elsif command='cancel' then
  delete from forkcast_private.scan_invites where invite_id=(args->>'id')::uuid returning * into ticket;
  if not found then return null; end if;
  insert into forkcast_private.invitation_history
   values(ticket.invite_id,ticket.issuer,ticket.label,ticket.kind,'canceled',clock_timestamp(),null);
 end if;
 board:=board||jsonb_build_object('history',coalesce((
  select jsonb_agg(jsonb_build_object(
   'id',h.invite_id,'name',h.label,'kind',h.kind,'status',h.outcome,'time',h.resolved,
   'device',h.recipient,
   'uses',(select count(*) from forkcast_private.scan_usage u
     where u.device_id=h.recipient and u.started>=h.resolved and u.started<h.next_grant),
   'renewed',h.next_grant<>'infinity'::timestamptz
  ) order by h.resolved desc)
  from (
   select *,lead(resolved,1,'infinity'::timestamptz) over(partition by recipient order by resolved) next_grant
   from forkcast_private.invitation_history where resolved>now()-interval '31 days'
  ) h
 ),'[]'::jsonb));
 return board||jsonb_build_object('pending',coalesce((select jsonb_agg(jsonb_build_object(
 'id',invite_id,'name',label,'kind',kind,'expires',expires) order by expires) from forkcast_private.scan_invites),'[]'::jsonb));
end $$;
revoke all on function public.scan_access(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.scan_access(text,text,jsonb) to service_role;
