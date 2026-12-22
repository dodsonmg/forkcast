alter table forkcast_private.receipts add column tip_cents integer not null default 0
 check(tip_cents between 0 and 99999999);
create table forkcast_private.claims(
 event_id uuid references forkcast_private.receipts(event_id) on delete cascade,
 line_id text not null,
 actor_id uuid not null,
 qty integer not null check(qty between 1 and 999),
 primary key(event_id,line_id,actor_id),
 foreign key(event_id,actor_id) references forkcast_private.participants(event_id,id) on delete cascade
);
alter table forkcast_private.claims enable row level security;
revoke all on forkcast_private.claims from public,anon,authenticated;
grant select,insert,update,delete on forkcast_private.claims to service_role;

-- Reuse v0.5 authentication and its transaction-scoped event row lock.
alter function public.forkcast_event(text,text,text,jsonb) set schema forkcast_private;
create function public.forkcast_event(action text,event_token text,participant_token text,payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 snapshot jsonb; receipt jsonb; meal uuid; actor uuid; capacity integer;
 current_qty integer; desired integer; taken integer; line text; invalid_lines text[]; tip integer;
begin
 if action in ('claim','publishReceipt') then
  snapshot:=forkcast_private.forkcast_event('get',event_token,participant_token,'{}');
  if snapshot ? 'error' then return snapshot; end if;
  meal:=(snapshot->>'id')::uuid;
  actor:=(snapshot->>'you')::uuid;
  receipt:=snapshot->'receipt';
  if payload->'version' is distinct from coalesce(receipt->'version','0'::jsonb) then
   return jsonb_build_object('error','conflict');
  end if;
  if action='claim' then
   if jsonb_typeof(payload) is distinct from 'object' or payload-'version'-'line'-'qty'-'previous'<>'{}'::jsonb
    or jsonb_typeof(payload->'line') is distinct from 'string'
    or jsonb_typeof(payload->'qty') is distinct from 'number'
    or jsonb_typeof(payload->'previous') is distinct from 'number'
    or payload->>'qty' !~ '^[0-9]{1,3}$' or payload->>'previous' !~ '^[0-9]{1,3}$'
   then return jsonb_build_object('error','invalid_request'); end if;
   line:=payload->>'line';
   desired:=(payload->>'qty')::integer;
   select (i->>'qty')::integer into capacity from jsonb_array_elements(receipt->'bill'->'items') i where i->>'id'=line;
   if capacity is null then return jsonb_build_object('error','invalid_line'); end if;
   select coalesce(sum(qty) filter(where actor_id=actor),0),coalesce(sum(qty) filter(where actor_id<>actor),0)
    into current_qty,taken from forkcast_private.claims where event_id=meal and line_id=line;
   if current_qty<>(payload->>'previous')::integer then return jsonb_build_object('error','conflict'); end if;
   if desired+taken>capacity then return jsonb_build_object('error','claimed'); end if;
   if desired=0 then
    delete from forkcast_private.claims where event_id=meal and actor_id=actor and line_id=line;
   else
    insert into forkcast_private.claims(event_id,line_id,actor_id,qty) values(meal,line,actor,desired)
    on conflict(event_id,line_id,actor_id) do update set qty=excluded.qty;
   end if;
  else
   if receipt->>'owner' is not null and receipt->>'owner'<>actor::text then return jsonb_build_object('error','conflict'); end if;
   if payload ? 'tip' and (jsonb_typeof(payload->'tip')<>'number' or payload->>'tip' !~ '^[0-9]{1,8}$')
    then return jsonb_build_object('error','invalid_request'); end if;
   select coalesce((payload->>'tip')::integer,tip_cents) into tip from forkcast_private.receipts where event_id=meal;
   tip:=coalesce(tip,(payload->>'tip')::integer,0);
   -- Preserve claims on matching lines if all claimed units still fit.
   select array_agg(c.line_id) into invalid_lines from
    (select line_id,sum(qty) as used from forkcast_private.claims where event_id=meal group by line_id) c
   where payload->'replace'='true'::jsonb or not exists(
    select from jsonb_array_elements(receipt->'bill'->'items') old_i
    join jsonb_array_elements(payload->'bill'->'items') new_i on new_i->>'id'=old_i->>'id'
    where old_i->>'id'=c.line_id and old_i->>'name'=new_i->>'name' and old_i->'unit'=new_i->'unit'
     and (new_i->>'qty')::integer>=c.used);
   if invalid_lines is not null and payload->'release' is distinct from 'true'::jsonb then
    return jsonb_build_object('error','confirm_release');
   end if;
   snapshot:=forkcast_private.forkcast_event(action,event_token,participant_token,payload);
   if snapshot ? 'error' then return snapshot; end if;
   delete from forkcast_private.claims where event_id=meal and line_id=any(invalid_lines);
   update forkcast_private.receipts set tip_cents=tip where event_id=meal;
  end if;
 else
  snapshot:=forkcast_private.forkcast_event(action,event_token,participant_token,payload);
 end if;
 if snapshot->'receipt'->>'owner' is null then return snapshot; end if;
 meal:=(snapshot->>'id')::uuid;
 return jsonb_set(snapshot,'{receipt}',snapshot->'receipt'||jsonb_build_object(
  'tip',(select tip_cents from forkcast_private.receipts where event_id=meal),
  'claims',(select coalesce(jsonb_agg(jsonb_build_object('line',line_id,'actor',actor_id,'qty',qty)
    order by line_id,actor_id),'[]'::jsonb) from forkcast_private.claims where event_id=meal)));
end $$;
revoke all on function public.forkcast_event(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.forkcast_event(text,text,text,jsonb) to service_role;
