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
 await call('close',a)
 await call('claim',b,one,404)
 console.log('Concurrent claims, ownership and correction tests passed')
}finally{
 await Promise.all([call('close',a,{},[200,404]),call('close',c,{},[200,404],other)])
}
