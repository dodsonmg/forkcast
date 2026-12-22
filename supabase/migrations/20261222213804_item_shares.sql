-- Each split key is a receipt line ID plus a unit slot. Whole claims stay on the original ID.
alter table forkcast_private.receipts add column splits jsonb not null default '{}'
 check(jsonb_typeof(splits)='object');

create or replace function public.forkcast_event(action text,event_token text,participant_token text,payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 snapshot jsonb; receipt jsonb; meal uuid; actor uuid; capacity integer;
 current_qty integer; desired integer; taken integer; line text; invalid_lines text[]; tip integer;
 parts jsonb; entry record; units integer; slots integer;
begin
 if action in ('claim','publishReceipt','splitItems') then
  snapshot:=forkcast_private.forkcast_event('get',event_token,participant_token,'{}');
  if snapshot ? 'error' then return snapshot; end if;
  meal:=(snapshot->>'id')::uuid;
  actor:=(snapshot->>'you')::uuid;
  receipt:=snapshot->'receipt';
  if payload->'version' is distinct from coalesce(receipt->'version','0'::jsonb) then
   return jsonb_build_object('error','conflict');
  end if;
  select splits into parts from forkcast_private.receipts where event_id=meal;
  if action='splitItems' then
   if parts is null or payload-'version'-'splits'<>'{}'::jsonb or jsonb_typeof(payload->'splits') is distinct from 'object' then
    return jsonb_build_object('error','invalid_request');
   end if;
   -- Validate the complete proposed layout before writing anything.
   if (select count(*) from jsonb_object_keys(payload->'splits'))>80 then
    return jsonb_build_object('error','invalid_request');
   end if;
   for entry in select * from jsonb_each(payload->'splits') loop
    if entry.key !~ '^[a-f0-9-]{36}:[1-9][0-9]{0,2}$' or entry.value::text !~ '^([2-9]|[1-9][0-9])$' then
     return jsonb_build_object('error','invalid_request');
    end if;
    line:=split_part(entry.key,':',1);
    select (i->>'qty')::integer into units from jsonb_array_elements(receipt->'bill'->'items') i where i->>'id'=line;
    if units is null or split_part(entry.key,':',2)::integer>units then return jsonb_build_object('error','invalid_line'); end if;
    select count(*) into slots from jsonb_object_keys(payload->'splits') k where split_part(k,':',1)=line;
    if slots>units then return jsonb_build_object('error','invalid_line'); end if;
    if slots+(select coalesce(sum(qty),0) from forkcast_private.claims where event_id=meal and line_id=line)>units then
     return jsonb_build_object('error','claimed');
    end if;
   end loop;
   if exists(select from forkcast_private.claims where event_id=meal and parts ? line_id
     and parts->line_id is distinct from payload->'splits'->line_id) then
    return jsonb_build_object('error','claimed');
   end if;
   update forkcast_private.receipts set splits=payload->'splits',version=version+1 where event_id=meal;
   snapshot:=forkcast_private.forkcast_event('get',event_token,participant_token,'{}');
  elsif action='claim' then
   if jsonb_typeof(payload) is distinct from 'object' or payload-'version'-'line'-'qty'-'previous'<>'{}'::jsonb
    or jsonb_typeof(payload->'line') is distinct from 'string'
    or jsonb_typeof(payload->'qty') is distinct from 'number'
    or jsonb_typeof(payload->'previous') is distinct from 'number'
    or payload->>'qty' !~ '^[0-9]{1,3}$' or payload->>'previous' !~ '^[0-9]{1,3}$'
   then return jsonb_build_object('error','invalid_request'); end if;
   line:=payload->>'line';
   desired:=(payload->>'qty')::integer;
   select (i->>'qty')::integer into capacity from jsonb_array_elements(receipt->'bill'->'items') i where i->>'id'=line;
   if parts ? line then
    capacity:=(parts->>line)::integer;
   else
    capacity:=capacity-(select count(*) from jsonb_object_keys(parts) k where split_part(k,':',1)=line);
   end if;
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
   -- Keep slots only on unchanged lines. Quantity changes invalidate slot identities.
   select coalesce(jsonb_object_agg(k,v),'{}'::jsonb) into parts
   from jsonb_each(parts) as part(k,v)
   join jsonb_array_elements(receipt->'bill'->'items') old_i on old_i->>'id'=split_part(k,':',1)
   join jsonb_array_elements(payload->'bill'->'items') new_i on new_i->>'id'=old_i->>'id'
   where payload->'replace' is distinct from 'true'::jsonb and old_i->'name'=new_i->'name'
    and old_i->'unit'=new_i->'unit' and old_i->'qty'=new_i->'qty';
   -- Preserve claims on matching lines if all claimed units still fit.
   select array_agg(c.line_id) into invalid_lines from
    (select line_id,sum(qty) as used from forkcast_private.claims where event_id=meal group by line_id) c
   where payload->'replace'='true'::jsonb or (not (parts ? c.line_id) and not exists(
    select from jsonb_array_elements(receipt->'bill'->'items') old_i
    join jsonb_array_elements(payload->'bill'->'items') new_i on new_i->>'id'=old_i->>'id'
    where old_i->>'id'=c.line_id and old_i->>'name'=new_i->>'name' and old_i->'unit'=new_i->'unit'
     and (new_i->>'qty')::integer>=c.used));
   if invalid_lines is not null and payload->'release' is distinct from 'true'::jsonb then
    return jsonb_build_object('error','confirm_release');
   end if;
   snapshot:=forkcast_private.forkcast_event(action,event_token,participant_token,payload);
   if snapshot ? 'error' then return snapshot; end if;
   delete from forkcast_private.claims where event_id=meal and line_id=any(invalid_lines);
   update forkcast_private.receipts set tip_cents=tip,splits=parts where event_id=meal;
  end if;
 else
  snapshot:=forkcast_private.forkcast_event(action,event_token,participant_token,payload);
 end if;
 if snapshot->'receipt'->>'owner' is null then return snapshot; end if;
 meal:=(snapshot->>'id')::uuid;
 return jsonb_set(snapshot,'{receipt}',snapshot->'receipt'||jsonb_build_object(
  'splits',(select splits from forkcast_private.receipts where event_id=meal),
  'tip',(select tip_cents from forkcast_private.receipts where event_id=meal),
  'claims',(select coalesce(jsonb_agg(jsonb_build_object('line',line_id,'actor',actor_id,'qty',qty)
    order by line_id,actor_id),'[]'::jsonb) from forkcast_private.claims where event_id=meal)));
end $$;
revoke all on function public.forkcast_event(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.forkcast_event(text,text,text,jsonb) to service_role;
