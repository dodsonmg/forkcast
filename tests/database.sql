\set ON_ERROR_STOP on
begin;
-- No public bootstrap, and knowledge of the displayed digest is insufficient.
insert into forkcast_private.scan_devices(approval_id,label,kind,remaining,until_at)
 values(encode(extensions.digest(repeat('1',64),'sha256'),'hex'),'Owner','owner',0,'infinity');
set local role service_role;
do $access$
declare
 first_key text:=repeat('1',64); backup text:=repeat('2',64);
 approval text:=encode(extensions.digest(backup,'sha256'),'hex');
 board jsonb; actor uuid; rid uuid:=gen_random_uuid();
begin
 if has_function_privilege('anon','public.manage_scans(text,text,jsonb)','EXECUTE')
  or has_function_privilege('authenticated','public.manage_scans(text,text,jsonb)','EXECUTE')
  or public.manage_scans(backup,'dashboard','{}') is not null then raise exception 'access leak'; end if;
 actor:=(public.forkcast_event('create',repeat('3',64),repeat('4',64),'{"name":"Access","display_name":"Owner"}')->>'you')::uuid;
 board:=public.manage_scans(first_key,'owner',jsonb_build_object('approval',approval,'label','Backup'));
 if jsonb_array_length(board->'devices') is distinct from 2 or board::text like '%'||approval||'%'
  or public.manage_scans(approval,'dashboard','{}') is not null
  or public.manage_scans(backup,'dashboard','{}') is null
  or not public.authorize_scan(actor,backup,rid) then raise exception 'owner enrollment'; end if;
 perform public.settle_scan(rid,100);
 if public.manage_scans(first_key,'pause','{"paused":true}') is null
  or public.authorize_scan(actor,backup,null) or public.authorize_scan(actor,first_key,gen_random_uuid()) then raise exception 'pause'; end if;
 perform public.manage_scans(first_key,'pause','{"paused":false}');
 if public.manage_scans(first_key,'revoke',board->'devices'->0) is not null
  or public.manage_scans(first_key,'revoke',board->'devices'->1) is null
  or public.manage_scans(backup,'dashboard','{}') is not null or public.authorize_scan(actor,backup,null)
  or not public.authorize_scan(actor,first_key,null) then raise exception 'revocation'; end if;
end $access$;
do $links$
declare
 k text:=repeat('1',64); friend text:=repeat('5',64); g text:=repeat('6',64);
 ticket jsonb; result jsonb;
begin
 if has_function_privilege('authenticated','public.scan_access(text,text,jsonb)','EXECUTE')
  or public.scan_access(friend,'invite','{"kind":"guest","label":"Test"}') is not null
  or public.scan_access(k,'invite','{"kind":"owner","label":"Test"}') is not null then raise exception 'role escalation'; end if;
 ticket:=public.scan_access(k,'invite','{"kind":"trusted","label":"Test"}');
 result:=public.scan_access(friend,'redeem',jsonb_build_object('code',ticket->>'code'));
 if result->>'kind' is distinct from 'trusted' or public.scan_access(friend,'dashboard','{}') is not null
  or public.scan_access(g,'redeem',jsonb_build_object('code',ticket->>'code')) is not null then raise exception 'single use'; end if;
 ticket:=public.scan_access(k,'invite','{"kind":"guest","label":"Test"}');
 if public.scan_access(k,'cancel',ticket->'pending'->0) is null
  or public.scan_access(g,'redeem',jsonb_build_object('code',ticket->>'code')) is not null then raise exception 'cancel'; end if;
 ticket:=public.scan_access(k,'invite','{"kind":"guest","label":"Test"}');
 if public.scan_access(repeat('2',64),'redeem',jsonb_build_object('code',ticket->>'code')) is not null
  then raise exception 'revoked enrollment'; end if;
 result:=public.scan_access(g,'redeem',jsonb_build_object('code',ticket->>'code'));
 if result->>'kind' is distinct from 'guest'
  or not exists(select from forkcast_private.scan_devices where kind='guest' and remaining=10 and until_at=now()+interval '7 days')
  then raise exception 'guest'; end if;
 if has_table_privilege('anon','forkcast_private.invitation_history','SELECT')
  or has_table_privilege('authenticated','forkcast_private.invitation_history','SELECT')
  or (select count(*) from forkcast_private.invitation_history where outcome='accepted')<>2
  or (select count(*) from forkcast_private.invitation_history where outcome='canceled')<>1
  then raise exception 'invitation history or privileges'; end if;
end $links$;
reset role;
set local role service_role;
do $rate$ begin if not public.forkcast_limit('other') or not public.forkcast_limit('other') or public.forkcast_limit('invalid') then raise exception 'rate limiter regression'; end if; end $rate$;
reset role;
do $test$
declare a text:=repeat('a',64); b text:=repeat('b',64); c text:=repeat('c',64); d text:=repeat('d',64); z jsonb; eid uuid; otherid uuid; device text:=repeat('f',64); approval text:=encode(extensions.digest(device,'sha256'),'hex');
 owner_actor uuid; guest uuid; second_actor uuid; request uuid:=gen_random_uuid();
begin
 if has_schema_privilege('anon','forkcast_private','USAGE') or has_table_privilege('authenticated','forkcast_private.events','SELECT') or has_function_privilege('anon','public.forkcast_event(text,text,text,jsonb)','EXECUTE') or has_function_privilege('authenticated','public.forkcast_event(text,text,text,jsonb)','EXECUTE') then raise exception 'public privileges leaked'; end if;
 z:=public.forkcast_event('create',a,b,'{"name":"Test meal","display_name":"A"}'); eid:=(z->>'id')::uuid; if eid is null then raise exception 'create failed'; end if;
 z:=public.forkcast_event('create',a,b,'{"name":"Test meal","display_name":"A"}'); if jsonb_array_length(z->'participants')<>1 then raise exception 'duplicate create'; end if;
 z:=public.forkcast_event('get',a,c,'{}'); if z->>'error' is distinct from 'unauthorized' then raise exception 'unauthorized read'; end if;
 z:=public.forkcast_event('create',d,c,'{"name":"Other","display_name":"C"}'); otherid:=(z->>'id')::uuid;
 z:=public.forkcast_event('get',d,b,'{}'); if z->>'error' is distinct from 'unauthorized' then raise exception 'cross-event read'; end if;
 z:=public.forkcast_event('join',a,repeat('e',64),'{"display_name":"E"}'); if jsonb_array_length(z->'participants')<>2 then raise exception 'join failed'; end if;
 z:=public.forkcast_event('update',a,b,jsonb_build_object('name','Edited','date',(current_date+10)::text,'place','Venue','version',1)); if z->>'version' is distinct from '2' then raise exception 'update failed'; end if;
 if (select expires_at from forkcast_private.events where id=eid) is distinct from ((current_date+40)::timestamp at time zone 'UTC') then raise exception 'expiry wrong'; end if;
 z:=public.forkcast_event('update',a,repeat('e',64),'{"name":"Stale","date":"","place":"","version":1}'); if z->>'error' is distinct from 'conflict' then raise exception 'stale write'; end if;
 if has_table_privilege('anon','forkcast_private.date_votes','SELECT')
    or has_table_privilege('authenticated','forkcast_private.date_options','INSERT') then raise exception 'poll privileges'; end if;
 if public.forkcast_event('propose',a,b,jsonb_build_object('date',current_date))->>'error' is distinct from 'stage_changed' then raise exception 'confirmed unlocked'; end if;
 perform public.forkcast_event('update',a,b,'{"name":"Edited","date":"","place":"","version":2}');
 z:=public.forkcast_event('propose',a,b,'{"date":"2027-02-29"}');
 if z->>'error' is distinct from 'invalid_details' then raise exception 'calendar validation'; end if;
 z:=jsonb_build_object('date',current_date);
 perform public.forkcast_event('propose',a,b,z);
 perform public.forkcast_event('propose',d,c,z);
 z:=z||'{"choice":"Maybe"}'::jsonb;
 perform public.forkcast_event('stage',a,b,'{"version":3,"tool":"dates","voting":true}');
 perform public.forkcast_event('stage',d,c,'{"version":1,"tool":"dates","voting":true}');
 perform public.forkcast_event('vote',a,b,z);
 perform public.forkcast_event('vote',d,c,z);
 if (select count(*) from forkcast_private.date_votes where event_id in (eid,otherid))<>2 then raise exception 'missing ballots'; end if;
 begin
  insert into forkcast_private.date_votes select eid,current_date,id,'No' from forkcast_private.participants where event_id=otherid;
  raise exception 'cross-event foreign key missing';
 exception when foreign_key_violation then null; end;
 if has_table_privilege('anon','forkcast_private.places','SELECT') or has_table_privilege('authenticated','forkcast_private.preferences','INSERT') then raise exception 'place privileges'; end if;
 z:=public.forkcast_event('suggest',a,b,'{"name":"Test"}');
 z:=jsonb_build_object('ids',jsonb_build_array(z#>>'{places,options,0,id}'));
 perform public.forkcast_event('suggest',d,c,'{"name":"Other place"}');
 perform public.forkcast_event('stage',d,c,'{"version":2,"tool":"places","voting":true}');
 perform public.forkcast_event('stage',a,b,'{"version":4,"tool":"places","voting":true}');
 if public.forkcast_event('rank',d,c,z)->>'error' is distinct from 'invalid_place' then raise exception 'foreign option'; end if;
 if public.forkcast_event('rank',a,b,z)#>'{places,mine}' is distinct from z->'ids' then raise exception 'rank failed'; end if;
 if has_table_privilege('anon','forkcast_private.receipts','SELECT') or has_function_privilege('authenticated','public.reserve_scan(uuid,uuid)','EXECUTE') then raise exception 'receipt privileges'; end if;
 z:=public.forkcast_event('get',a,b);
 insert into forkcast_private.scan_grants values((z->>'you')::uuid,now()+interval '1 hour',2);
 if not public.scan_allowed((z->>'you')::uuid) then raise exception 'preflight failed'; end if;
 if not public.reserve_scan((z->>'you')::uuid,eid) or public.reserve_scan((z->>'you')::uuid,otherid) then raise exception 'scan concurrency'; end if;
 perform public.settle_scan(eid,1000);
 if public.reserve_scan((z->>'you')::uuid,eid) then raise exception 'scan replay'; end if;
 delete from forkcast_private.scan_grants where actor=(z->>'you')::uuid;
 if public.scan_allowed((z->>'you')::uuid) or public.reserve_scan((z->>'you')::uuid,otherid) then raise exception 'revoked grant'; end if;
 z:=public.forkcast_event('publishReceipt',a,b,'{"version":0,"bill":{"items":[]}}');
 if z->'receipt'->>'version' is distinct from '1' then raise exception 'receipt publish'; end if;
 owner_actor:=(z->'receipt'->>'owner')::uuid;
 guest:=(public.forkcast_event('get',a,repeat('e',64))->>'you')::uuid;
 second_actor:=(public.forkcast_event('get',d,c)->>'you')::uuid;
 if has_table_privilege('authenticated','forkcast_private.scan_devices','SELECT')
  or has_function_privilege('anon','public.authorize_scan(uuid,text,uuid)','EXECUTE') then raise exception 'device privileges'; end if;
 insert into forkcast_private.scan_devices values(approval,now()+interval '1 day',2);
 if public.authorize_scan(owner_actor,approval,null) or public.authorize_scan(guest,device,request)
  or public.authorize_scan(gen_random_uuid(),device,null) then raise exception 'unauthorized device'; end if;
 if not public.authorize_scan(owner_actor,device,null) or not public.authorize_scan(second_actor,device,null)
  or not public.authorize_scan(owner_actor,device,request) then raise exception 'device approval'; end if;
 if public.authorize_scan(second_actor,device,gen_random_uuid()) then raise exception 'concurrent scan'; end if;
 perform public.settle_scan(request,500);
 if public.authorize_scan(second_actor,device,request) then raise exception 'device replay'; end if;
 update forkcast_private.scan_devices set until_at=now() where approval_id=approval;
 if public.authorize_scan(owner_actor,device,null) then raise exception 'expired device'; end if;
 update forkcast_private.scan_devices set until_at=now()+interval '1 day' where approval_id=approval;
 if has_table_privilege('anon','forkcast_private.claims','SELECT') or has_table_privilege('authenticated','forkcast_private.claims','INSERT') then raise exception 'claim access'; end if;
 z:=public.forkcast_event('publishReceipt',a,b,'{"version":1,"bill":{"items":[{"id":"x","qty":1}]}}');
 if public.forkcast_event('splitItems',a,b,'{"version":2,"splits":{"other:1":2}}')->>'error' is distinct from 'invalid_request' then raise exception 'invalid split'; end if;
 z:=public.forkcast_event('claim',a,b,'{"version":2,"line":"x","previous":0,"qty":1}');
 if jsonb_array_length(z->'receipt'->'claims') is distinct from 1 then raise exception 'claim failed %',z->>'error'; end if;
 if public.forkcast_event('claim',a,repeat('e',64),'{"version":2,"line":"x","previous":0,"qty":1}')->>'error' is distinct from 'claimed' then raise exception 'claim collision'; end if;
 z:=public.forkcast_event('close',a,repeat('e',64),'{}'); if z->>'closed' is distinct from 'true' or exists(select 1 from forkcast_private.participants where event_id=eid) then raise exception 'cascade failed'; end if;
 if exists(select from forkcast_private.claims where event_id=eid) then raise exception 'claim cascade'; end if;
 if not public.authorize_scan(second_actor,device,gen_random_uuid()) or public.authorize_scan(second_actor,device,null)
  then raise exception 'cross-meal allowance'; end if;
 delete from forkcast_private.scan_devices where approval_id=approval;
 if public.authorize_scan(second_actor,device,null) then raise exception 'revoked device'; end if;
 insert into forkcast_private.scan_grants values(second_actor,now()+interval '1 day',1);
 z:=public.forkcast_event('publishReceipt',d,c,'{"version":0,"bill":{"items":[]}}');
 update forkcast_private.events set expires_at=now()-interval '1 second' where id=otherid;
 if public.authorize_scan(second_actor,null,null) then raise exception 'expired meal scan'; end if;
 z:=public.forkcast_event('get',d,c,'{}'); if z->>'error' is distinct from 'not_found' then raise exception 'expired access'; end if;
 if not exists(select 1 from cron.job where jobname='forkcast-expire-meals' and active) then raise exception 'cleanup not scheduled'; end if;
 if public.forkcast_event('splitItems',d,c,'{"version":1,"splits":{}}')->>'error' is distinct from 'not_found' then raise exception 'expired split'; end if;
 if public.forkcast_event('claim',d,c,'{}')->>'error' is distinct from 'not_found' then raise exception 'expired claim'; end if;
 if public.forkcast_event('vote',d,c,jsonb_build_object('date',current_date,'choice','Yes'))->>'error' is distinct from 'not_found' then raise exception 'expired vote'; end if;
 delete from forkcast_private.events where expires_at<=now();
 if exists(select 1 from forkcast_private.participants where event_id=otherid) then raise exception 'expiry cascade failed'; end if;
 if exists(select from forkcast_private.date_options where event_id in (eid,otherid))
    or exists(select from forkcast_private.date_votes where event_id in (eid,otherid)) then raise exception 'orphaned poll'; end if;
 if exists(select from forkcast_private.places where event_id=eid) or exists(select from forkcast_private.preferences where event_id=eid) then raise exception 'orphaned places'; end if;
 if exists(select from forkcast_private.receipts where event_id in (eid,otherid)) or exists(select from forkcast_private.scan_grants where actor=second_actor) then raise exception 'receipt cascade'; end if;
end $test$;
rollback;
\echo Database lifecycle and access assertions passed
