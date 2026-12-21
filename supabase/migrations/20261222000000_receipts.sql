create table forkcast_private.receipts (
 event_id uuid primary key,
 owner_id uuid not null,
 version integer not null check(version>0),
 bill jsonb not null check(jsonb_typeof(bill->'items')='array' and octet_length(bill::text)<=65536),
 foreign key(event_id,owner_id) references forkcast_private.participants(event_id,id) on delete cascade
);
alter table forkcast_private.receipts enable row level security;
revoke all on forkcast_private.receipts from public,anon,authenticated;
grant select,insert,update on forkcast_private.receipts to service_role;

create or replace function public.forkcast_event(action text, event_token text, participant_token text, payload jsonb default '{}'::jsonb) returns jsonb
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
 -- The existing event lock serializes writes and snapshot reads for this meal.
 -- Poll writes do not consume the version used by the details editor.
 -- Check under the same event lock as the write, even for stale clients.
 if (action in ('vote','propose') and (e.confirmed_date is not null or e.date_voting<>(action='vote')))
 or (action in ('rank','suggest','removePlace') and (e.confirmed_restaurant is not null or e.place_voting<>(action='rank'))) then
  return jsonb_build_object('error','stage_changed');
 end if;
 if action='publishReceipt' then
  select version into v from forkcast_private.receipts where event_id=e.id;
  if exists(select from forkcast_private.receipts where event_id=e.id and owner_id<>u.id)
   or payload->'version' is distinct from to_jsonb(coalesce(v,0)) then
   return jsonb_build_object('error','conflict');
  end if;
  insert into forkcast_private.receipts(event_id,owner_id,version,bill)
   values(e.id,u.id,coalesce(v,0)+1,payload->'bill')
   on conflict(event_id) do update set version=excluded.version,bill=excluded.bill;
 elsif action='stage' then
  if jsonb_typeof(payload) is distinct from 'object' or coalesce(payload->>'tool','') not in ('dates','places')
     or jsonb_typeof(payload->'voting') is distinct from 'boolean'
     or payload-'tool'-'version'-'voting'<>'{}'::jsonb then return jsonb_build_object('error','invalid_request'); end if;
  if payload->'version' is distinct from to_jsonb(e.version) then return jsonb_build_object('error','conflict'); end if;
  if payload->>'tool'='dates' then
   if e.confirmed_date is not null or ((payload->>'voting')::boolean and not exists(select from forkcast_private.date_options where event_id=e.id)) then
    return jsonb_build_object('error','stage_changed');
   end if;
   update forkcast_private.events set date_voting=(payload->>'voting')::boolean,version=version+1 where id=e.id returning * into e;
  else
   if e.confirmed_restaurant is not null or ((payload->>'voting')::boolean and not exists(select from forkcast_private.places where event_id=e.id)) then
    return jsonb_build_object('error','stage_changed');
   end if;
   update forkcast_private.events set place_voting=(payload->>'voting')::boolean,version=version+1 where id=e.id returning * into e;
  end if;
 elsif action in ('propose','vote') then
  if jsonb_typeof(payload) is distinct from 'object'
     or coalesce(payload->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or not pg_catalog.pg_input_is_valid(payload->>'date','date') then
   return jsonb_build_object('error','invalid_details');
  end if;
  d:=(payload->>'date')::date;
  if action='propose' then
   if payload - 'date' <> '{}'::jsonb or d not between current_date-29 and current_date+730 then
    return jsonb_build_object('error','invalid_details');
   end if;
   insert into forkcast_private.date_options values(e.id,d) on conflict do nothing;
  else
   if payload - 'date' - 'choice' <> '{}'::jsonb
      or coalesce(payload->>'choice','') not in ('Yes','Maybe','No')
      or not exists(select from forkcast_private.date_options where event_id=e.id and day=d) then
    return jsonb_build_object('error','invalid_vote');
   end if;
   insert into forkcast_private.date_votes values(e.id,d,u.id,payload->>'choice')
   on conflict(event_id,day,participant_id) do update set choice=excluded.choice;
  end if;
 elsif action in ('suggest','removePlace','rank') then
  if jsonb_typeof(payload) is distinct from 'object' then return jsonb_build_object('error','invalid_request'); end if;
  if action='suggest' then
   n:=trim(regexp_replace(payload->>'name','[[:space:]]+',' ','g'));
   if jsonb_typeof(payload->'name') is distinct from 'string' or length(n) not between 1 and 100 or payload-'name'<>'{}'::jsonb then
    return jsonb_build_object('error','invalid_name');
   end if;
   if exists(select from forkcast_private.places where event_id=e.id and lower(name)=lower(n)) then
    return jsonb_build_object('error','duplicate_place');
   end if;
   if (select count(*) from forkcast_private.places where event_id=e.id)>=30 then return jsonb_build_object('error','places_full'); end if;
   insert into forkcast_private.places(event_id,name) values(e.id,n);
  elsif action='removePlace' then
   if payload-'id'<>'{}'::jsonb then return jsonb_build_object('error','invalid_request'); end if;
   delete from forkcast_private.places where event_id=e.id and id::text=payload->>'id';
   if not found then return jsonb_build_object('error','invalid_place'); end if;
  else
   if jsonb_typeof(payload->'ids') is distinct from 'array' or payload-'ids'<>'{}'::jsonb then
    return jsonb_build_object('error','invalid_request');
   end if;
   -- Check membership and uniqueness before touching the caller's ballot.
   if jsonb_array_length(payload->'ids')<>(
    select count(*) from forkcast_private.places p
    where p.event_id=e.id and p.id::text in (select jsonb_array_elements_text(payload->'ids'))
   ) then return jsonb_build_object('error','invalid_place'); end if;
   delete from forkcast_private.preferences where event_id=e.id and participant_id=u.id;
   insert into forkcast_private.preferences(event_id,participant_id,place_id,position_no)
    select e.id,u.id,item::uuid,ord from jsonb_array_elements_text(payload->'ids') with ordinality as ballot(item,ord);
  end if;
 elsif action='update' then
  v:=(payload->>'version')::integer;
  if v is distinct from e.version then return jsonb_build_object('error','conflict'); end if;
  n:=trim(payload->>'name'); d:=nullif(payload->>'date','')::date;
  if n is null or length(n) not between 1 and 80 or length(coalesce(payload->>'place',''))>100 or (d is not null and (d<current_date-29 or d>current_date+730)) then return jsonb_build_object('error','invalid_details'); end if;
  update forkcast_private.events set
   date_voting=case when e.confirmed_date is not null and d is null then exists(select from forkcast_private.date_options where event_id=e.id) else e.date_voting end,
   place_voting=case when e.confirmed_restaurant is not null and nullif(trim(payload->>'place'),'') is null then exists(select from forkcast_private.places where event_id=e.id) else e.place_voting end,
   name=n,confirmed_date=d,confirmed_restaurant=nullif(trim(payload->>'place'),''),expires_at=case when d is null then created_at+interval '30 days' else (d+30)::timestamp at time zone 'UTC' end,version=version+1 where id=e.id returning * into e;
 elsif action not in ('create','join','get') then return jsonb_build_object('error','invalid_action'); end if;
 return jsonb_build_object('id',e.id,'name',e.name,'date',coalesce(e.confirmed_date::text,''),'place',coalesce(e.confirmed_restaurant,''),'version',e.version,'expires_at',e.expires_at,'you',u.id,'dateVoting',e.date_voting,'placeVoting',e.place_voting,'places',jsonb_build_object(
   'options',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name) order by lower(p.name),p.id)
                      from forkcast_private.places p where p.event_id=e.id),'[]'::jsonb),
   'mine',coalesce((select jsonb_agg(place_id order by position_no) from forkcast_private.preferences
                    where event_id=e.id and participant_id=u.id),'[]'::jsonb),
   'ballots',coalesce((select jsonb_agg(ids order by ids) from (
     select jsonb_agg(place_id order by position_no) ids from forkcast_private.preferences
     where event_id=e.id group by participant_id
   ) ballots),'[]'::jsonb)
  ),
  'options',(
  select coalesce(jsonb_agg(jsonb_build_object('date',o.day,'votes',(
   select coalesce(jsonb_agg(jsonb_build_object('participantId',voter.participant_id,'choice',voter.choice)
                             order by voter.participant_id),'[]'::jsonb)
   from forkcast_private.date_votes voter where voter.event_id=e.id and voter.day=o.day
  )) order by o.day),'[]'::jsonb)
  from forkcast_private.date_options o where o.event_id=e.id
 ),'receipt',(select jsonb_build_object('owner',owner_id,'version',version,'bill',bill)
   from forkcast_private.receipts where event_id=e.id),'participants',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',display_name) order by created_at,id),'[]'::jsonb) from forkcast_private.participants where event_id=e.id));
end $$;
revoke all on function public.forkcast_event(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.forkcast_event(text,text,text,jsonb) to service_role;
