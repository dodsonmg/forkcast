import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';

const token=()=>randomBytes(32).toString('hex');
const [event,other,a,b,c]=Array.from({length:5},token);
async function call(action,participant_token,payload={},status=200,event_token=event){
 const r=await fetch('http://127.0.0.1:54321/functions/v1/meal',{
  method:'POST',headers:{'Content-Type':'application/json',Origin:'http://127.0.0.1:4173'},
  body:JSON.stringify({action,participant_token,event_token,payload}),signal:AbortSignal.timeout(15000)
 });
 assert.ok([status].flat().includes(r.status),action+' returned '+r.status);
 return r.json();
}
try {
 const alice=await call('create',a,{name:'Claim test',display_name:'A'})
 const bob=await call('join',b,{display_name:'B'})
 await call('create',c,{name:'Elsewhere',display_name:'C'},200,other)
 const tea={id:crypto.randomUUID(),name:'Tea',qty:1,unit:100,gross:100,discount:0}
 const soup={...tea,id:crypto.randomUUID(),name:'Soup',qty:2,unit:300,gross:600}
 const bill={items:[tea,soup],subtotal:700,discount:0,taxIncluded:false,tax:0,service:0,gratuity:0,total:700}
 const publish=(actor,version,extra={},status=200)=>call('publishReceipt',actor,{bill,version,tip:140,...extra},status)
 const first=await publish(a,0)
 assert.equal(first.receipt.tip,140)
 const one={line:tea.id,qty:1,previous:0,version:1}
 const second={...one,line:soup.id}
 await call('claim',c,one,403)
 await call('claim',a,one,403,other)
 await call('claim',b,{...one,actor:alice.you},400)
 await call('claim',b,{...one,qty:-1},400)
 await call('claim',b,{...one,qty:0.5},400)
 await call('claim',b,{...one,line:crypto.randomUUID()},400)
 await call('claim',b,{...one,version:2},409)
 await publish(b,1,{tip:999},409)
 await publish(a,1,{tip:-1},400)
 await publish(a,1,{tip:0.5},400)
 const race=await Promise.all([a,b].map(key=>call('claim',key,one,[200,409])))
 assert.equal(race.filter(v=>v.error==='claimed').length,1)
 const winner=race[0].error?b:a
 const loser=winner===a?b:a
 await call('claim',winner,one,409)
 await call('claim',loser,{...one,previous:1,qty:0},409)
 await Promise.all([a,b].map(key=>call('claim',key,second)))
 const snapshot=await call('get',b)
 assert.equal(snapshot.version,first.version)
 assert.equal(snapshot.receipt.claims.length,3)
 assert.deepEqual(snapshot.receipt.claims.filter(x=>x.line===soup.id).map(x=>x.actor).sort(),[alice.you,bob.you].sort())
 assert.equal(snapshot.receipt.claims.find(x=>x.line===tea.id).actor,winner===a?alice.you:bob.you)
 await call('claim',winner,{...one,qty:0,previous:1})
 await call('claim',loser,one)
 const amended={...bill,items:[tea,{...soup,qty:1,gross:300}],total:400,subtotal:400}
 assert.equal((await publish(a,1,{bill:amended},409)).error,'confirm_release')
 assert.equal((await call('get',b)).receipt.claims.length,3)
 const corrected=await publish(a,1,{bill:amended,release:true})
 assert.deepEqual(corrected.receipt.claims.map(x=>x.line),[tea.id])
 await call('claim',winner,second,409)
 await publish(b,2,{release:true,replace:true},409)
 const replaced=await publish(a,2,{release:true,replace:true,tip:0})
 assert.equal(replaced.receipt.claims.length,0)
 assert.equal(replaced.receipt.tip,0)
 assert.equal((await call('get',c,{},200,other)).receipt,null)
 const dish=tea.id+':1',starter=soup.id+':1'
 const splits={[dish]:3,[starter]:2}
 const edit=(version,splits,actor=b,status=200)=>call('splitItems',actor,{version,splits},status)
 await edit(3,splits,c,403)
 await edit(3,{[dish]:1},a,400)
 await edit(3,{[dish]:2.5},a,400)
 await edit(3,{[dish]:2,[tea.id+':2']:3},a,400)
 const edits=await Promise.all([a,b].map(actor=>edit(3,splits,actor,[200,409])))
 assert.equal(edits.filter(x=>x.error==='conflict').length,1)
 const shared=(await call('get',b)).receipt
 assert.deepEqual(shared.splits,splits)
 assert.deepEqual(shared.claims,[])
 await call('claim',a,{...one,version:4},409)
 await call('claim',a,{...second,qty:2,version:4},409)
 const portion={...one,line:dish,version:4}
 await Promise.all([a,b].map(actor=>call('claim',actor,portion)))
 await edit(4,{[dish]:2},a,409)
 assert.deepEqual((await call('get',a)).receipt.splits,splits)
 await call('claim',b,{...portion,previous:1,qty:3},409)
 const fixed=await publish(a,4)
 assert.deepEqual(fixed.receipt.splits,splits)
 assert.equal(fixed.receipt.claims.length,2)
 for(const actor of [a,b])await call('claim',actor,{...portion,previous:1,qty:0,version:5})
 assert.deepEqual((await edit(5,{})).receipt.splits,{})
 const concurrent=await Promise.all([edit(6,splits,b,[200,409]),call('claim',a,{...one,version:6},[200,409])])
 assert.equal(concurrent.filter(x=>x.error).length,1)
 await call('close',a)
 await call('claim',b,one,404)
 console.log('Concurrent claims, ownership and correction tests passed')
}finally{
 await Promise.all([call('close',a,{},[200,404]),call('close',c,{},[200,404],other)])
}

// Twelve participants compete for eleven identical servings.
const diners=Array.from({length:12},token)
const table=token()
const atTable=(action,key,payload,status=200)=>call(action,key,payload,status,table)
try{
 const host=await atTable('create',diners[0],{name:'Group',display_name:'Host'})
 const guests=await Promise.all(diners.slice(1).map((key,i)=>atTable('join',key,{display_name:'Guest '+i})))
 const item={id:crypto.randomUUID(),name:'Pizza',qty:11,unit:100,gross:1100,discount:0}
 const bill={items:[item],subtotal:1100,discount:0,taxIncluded:false,tax:0,service:0,gratuity:0,total:1100}
 await atTable('publishReceipt',diners[0],{version:0,bill,tip:0})
 const claim={line:item.id,version:1,previous:0,qty:1}
 const race=await Promise.all(diners.map(key=>atTable('claim',key,claim,[200,409])))
 assert.equal(race.filter(r=>r.error==='claimed').length,1)
 const lost=race.findIndex(r=>r.error==='claimed')
 const won=(lost+1)%diners.length
 const state=await atTable('get',diners[lost],{})
 assert.equal(state.participants.length,12)
 const ids=[host,...guests].map(p=>p.you)
 assert.deepEqual(state.receipt.claims.map(c=>c.actor).sort(),ids.filter((_,i)=>i!==lost).sort())
 await atTable('claim',diners[won],{...claim,previous:1,qty:0})
 const retry=await atTable('claim',diners[lost],claim)
 assert.deepEqual(retry.receipt.claims.map(c=>c.actor).sort(),ids.filter((_,i)=>i!==won).sort())
 console.log('Twelve-person race and recovery passed')
}finally{await atTable('close',diners[0],{},[200,404])}
