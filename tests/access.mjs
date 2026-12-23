import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const sql=q=>execFileSync('psql',['-Xq','postgresql://postgres:postgres@127.0.0.1:54322/postgres','-v','ON_ERROR_STOP=1','-c',q])
const token=()=>randomBytes(32).toString('hex')
const digest=k=>createHash('sha256').update(k).digest('hex')
const owner=token(),a=token(),b=token()
const ids=[owner,a,b].map(k=>"'"+digest(k)+"'").join(',')
async function call(device_token,command,args={},origin='http://127.0.0.1:4173'){
 return fetch('http://127.0.0.1:54321/functions/v1/meal/access',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({device_token,command,args}),signal:AbortSignal.timeout(15000)})
}
sql(`insert into forkcast_private.scan_devices(approval_id,label,kind,remaining,until_at) values ('${digest(owner)}','Test','owner',0,'infinity')`)
try{
 assert.equal((await call(owner,'dashboard',{},'https://invalid.example')).status,403)
 assert.equal((await call(digest(owner),'dashboard')).status,403)
 assert.equal((await call(a,'pause',{paused:true})).status,403)
 assert.equal((await call(owner,'invite',{label:'Test',kind:'owner'})).status,400)
 assert.equal((await call(owner,'pause',{paused:true,extra:1})).status,400)
 for(const paused of [true,false]){
  const response=await call(owner,"pause",{paused})
  assert.equal(response.status,200,"pause response")
  assert.equal((await response.json()).paused,paused)
 }
 const issue=async(kind='guest')=>{
  const start=Date.now()
  const r=await call(owner,'invite',{label:'Test '+kind,kind})
  assert.equal(r.status,200)
  const data=await r.json()
  const invite=data.pending.find(i=>i.kind===kind&&i.name==='Test '+kind)
  assert.ok(invite)
  const issued=Date.parse(invite.expires)-24*60*60*1000
  assert.ok(issued>=start-1000&&issued<=Date.now()+1000,kind+' must expire 24 hours after issue')
  return {code:data.code,id:invite.id}
 }
 const trusted=await issue('trusted')
 assert.equal((await call(owner,'cancel',{id:trusted.id})).status,200)
 assert.equal((await call(a,'redeem',{code:trusted.code})).status,403)
 const {code}=await issue()
 const results=await Promise.all([a,b].map(k=>call(k,'redeem',{code})))
 assert.deepEqual(results.map(r=>r.status).sort(),[200,403])
 assert.equal((await call(a,'dashboard')).status,403)
 const board=await (await call(owner,'dashboard')).json()
 assert.equal(board.devices.length,2)
 assert.ok(![code,owner,digest(owner)].some(s=>JSON.stringify(board).includes(s)))
 const next=await issue()
 sql(`update forkcast_private.scan_invites set expires=now()-interval '1 second' where digest='${digest(next.code)}'`)
 assert.equal((await call(a,'redeem',{code:next.code})).status,403)
 console.log('Access API and simultaneous redemption passed')
}finally{sql(`update forkcast_private.scan_control set paused=false where singleton;delete from forkcast_private.scan_devices where approval_id in (${ids})`)}
