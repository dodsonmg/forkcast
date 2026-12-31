// Disposable loopback database only. No Edge Function or provider calls.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const run=promisify(execFile)
const query=async sql=>(await run('psql',['-XAtq','postgresql://postgres:postgres@127.0.0.1:54322/postgres','-v','ON_ERROR_STOP=1','-c',sql])).stdout.trim()
const fixture=randomUUID()
const secret="encode(extensions.digest('"+fixture+"','sha256'),'hex')"
const approval="encode(extensions.digest("+secret+",'sha256'),'hex')"
const actor=randomUUID(),event=randomUUID(),device=randomUUID()
const reserve=()=>query(`set role service_role; select public.authorize_scan('${actor}',${secret},gen_random_uuid())`)
try{
 await query(`begin;
 insert into forkcast_private.events(id,access_hash,name) values ('${event}',extensions.digest('${fixture}','sha256'),'Test');
 insert into forkcast_private.participants(id,event_id,display_name,token_hash) values ('${actor}','${event}','Test',extensions.digest('${actor}','sha256'));
 insert into forkcast_private.scan_devices(approval_id,device_id,kind,remaining,until_at) values (${approval},'${device}','owner',0,'infinity');
 insert into forkcast_private.scan_usage(request_id,device_id,finished) select gen_random_uuid(),'${device}',true from generate_series(1,9);
 commit;`)
 assert.deepEqual((await Promise.all([reserve(),reserve()])).sort(),['f','t'])
 await query(`update forkcast_private.scan_usage set finished=true where device_id='${device}'`)
 assert.equal(await reserve(),'f','24-hour limit')
 await query(`update forkcast_private.scan_usage set started=now()-interval '2 days' where device_id='${device}';
 insert into forkcast_private.scan_usage(request_id,device_id,finished,started) select gen_random_uuid(),'${device}',true,now()-interval '2 days' from generate_series(1,90)`)
 assert.equal(await reserve(),'f','31-day limit')
 console.log('Concurrent final reservation and both spending limits passed')
}finally{
 await query(`delete from forkcast_private.scan_usage where device_id='${device}';
 delete from forkcast_private.scan_devices where device_id='${device}';
 delete from forkcast_private.events where id='${event}'`)
}

// The disposable installation has no provider key. Race for the last slot in each window.
const take=()=>query('set role service_role; select public.reserve_lookup()')
try{
 assert.equal(await take(),'f')
 await query('update forkcast_private.lookup_control set paused=false')
 for(const [limit,age] of [[30,'5 seconds'],[200,'1 hour'],[3000,'2 days']]){
  await query(`delete from forkcast_private.lookup_usage;
   insert into forkcast_private.lookup_usage select now()-interval '${age}' from generate_series(1,${limit-1})`)
  assert.deepEqual((await Promise.all([take(),take()])).sort(),['f','t'])
 }
 console.log('Concurrent Google Places limits passed')
}finally{
 await query('update forkcast_private.lookup_control set paused=true; delete from forkcast_private.lookup_usage')
}
