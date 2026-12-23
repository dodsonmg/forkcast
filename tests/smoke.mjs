import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {disposable,hostedSite} from '../supabase/functions/meal/site.mjs';
const live=process.argv.includes('--live');
const {endpoint,origin}=live?hostedSite(process.env.FORKCAST_SITE):disposable;
const token=()=>randomBytes(32).toString('hex');const event=token(),a=token(),b=token();let calls=0;
async function req(action,participant_token,payload={},event_token=event,requestOrigin=origin){
 if(++calls>12)throw Error('Request cap');
 const r=await fetch(endpoint,{
  method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Origin:requestOrigin},
  body:JSON.stringify({action,event_token,participant_token,payload}),signal:AbortSignal.timeout(15000)
 });
 // The Supabase gateway can rewrite CORS headers. Test enforcement separately.
 if(requestOrigin===origin)assert.ok([origin,'*'].includes(r.headers.get('access-control-allow-origin')),'Browser origin blocked');
 const body=await r.json();
 console.log(action+' HTTP '+r.status+(typeof body.error==='string'?' '+body.error.replace(/[^a-zA-Z0-9_]/g,'').slice(0,64):''));
 return {status:r.status,body}
}
let created=false;
try{
 const forbidden=await req('get',a,{},event,'https://wrong-origin.invalid');
 assert.equal(forbidden.status,403);
 assert.equal(forbidden.body.error,'origin_not_allowed');
 created=true; // attempt cleanup even if create succeeded but its response was lost
 const x=await req('create',a,{name:'Synthetic smoke test',display_name:'Test A'});assert.equal(x.status,200);
 assert.equal((await req('get',b)).status,403);
 assert.equal((await req('get',a,{},token())).status,404);
 const j=await req('join',b,{display_name:'Test B'});assert.equal(j.status,200);assert.equal(j.body.participants.length,2);
 assert.equal((await req('join',b,{display_name:'Test B'})).body.participants.length,2);
 const u=await req('update',b,{name:'Synthetic updated',date:'',place:'Test venue',version:x.body.version});assert.equal(u.status,200);
 assert.equal((await req('update',a,{name:'Stale',date:'',place:'',version:x.body.version})).status,409);
 assert.equal((await req('get',a)).body.place,'Test venue');
 assert.equal((await req('get','bad')).status,400);
 assert.equal((await req('close',a)).status,200);created=false;
 assert.equal((await req('get',b)).status,404);
 console.log('Smoke passed: '+calls+' requests');
}catch(error){console.error('Original smoke failure:',error.message);process.exitCode=1;}finally{if(created){try{const r=await req('close',a);assert.ok([200,404].includes(r.status),'Synthetic event cleanup failed')}catch(error){console.error('Cleanup failure:',error.message);process.exitCode=1;}}}
