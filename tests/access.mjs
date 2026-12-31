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
 assert.equal((await call(a,'pausePlaces',{paused:false})).status,403)
 for(const paused of [false,true]){
  const board=await (await call(owner,'pausePlaces',{paused})).json()
  assert.equal(board.lookup.paused,paused)
  assert.equal(board.lookup.configured,false)
 }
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
  return {code:data.code,id:invite.id,expires:invite.expires}
 }
 const trusted=await issue('trusted')
 assert.equal((await call(owner,'cancel',{id:trusted.id})).status,200)
 assert.equal((await call(a,'redeem',{code:trusted.code})).status,403)
 const {code,id,expires}=await issue()
 const rename={id,label:'New label'}
 assert.equal((await call(a,'renameInvite',rename)).status,403)
 for(const label of ['  ','x'.repeat(49),'bad\nlabel']){
  assert.equal((await call(owner,'renameInvite',{id,label})).status,400)
 }
 const changed=await (await call(owner,'renameInvite',rename)).json()
 assert.deepEqual(changed.pending.find(i=>i.id===id),{id,expires,name:rename.label,kind:'guest'})
 assert.equal(changed.history.find(h=>h.id===trusted.id).status,'canceled')
 const results=await Promise.all([a,b].map(k=>call(k,'redeem',{code})))
 assert.deepEqual(results.map(r=>r.status).sort(),[200,403])
 assert.equal((await call(a,'dashboard')).status,403)
 const board=await (await call(owner,'dashboard')).json()
 assert.equal(board.devices.length,2)
 assert.ok(![code,owner,digest(owner)].some(s=>JSON.stringify(board).includes(s)))
 const accepted=board.history.filter(h=>h.id===id)
 assert.equal(accepted.length,1)
 assert.equal(accepted[0].status,'accepted')
 assert.ok(Date.parse(accepted[0].time))
 const device=board.devices.find(d=>d.id===accepted[0].device)
 assert.equal(device.name,rename.label)
 assert.equal(device.remaining,10)
 const edit={id:device.id,label:'Renamed'}
 assert.equal((await call(a,'renameDevice',edit)).status,403)
 assert.equal((await call(owner,'renameInvite',rename)).status,403)
 const edited=await (await call(owner,'renameDevice',edit)).json()
 assert.deepEqual(edited.devices.find(d=>d.id===device.id),{...device,name:edit.label})
 assert.ok(!JSON.stringify(edited.history).includes(digest(code)))
 const next=await issue()
 sql(`update forkcast_private.scan_invites set expires=now()-interval '1 second' where digest='${digest(next.code)}'`)
 assert.equal((await call(a,'redeem',{code:next.code})).status,403)
 const dashboard=async()=>await (await call(owner,'dashboard')).json()
 assert.equal((await dashboard()).history.find(h=>h.id===next.id).status,'expired')
 sql(`update forkcast_private.invitation_history set resolved=now()-interval '32 days' where invite_id='${next.id}'`)
 assert.ok(!(await dashboard()).history.some(h=>h.id===next.id))
 console.log('Access API and simultaneous redemption passed')
}finally{sql(`update forkcast_private.scan_control set paused=false where singleton;delete from forkcast_private.scan_devices where approval_id in (${ids})`)}
