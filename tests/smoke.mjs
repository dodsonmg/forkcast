import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
const live=process.argv.includes('--live');
const endpoint=live?'https://lqjgfnajuihvpnkkviem.supabase.co/functions/v1/meal':'http://127.0.0.1:54321/functions/v1/meal';
const origin=live?'https://dodsonmg.github.io':'http://127.0.0.1:4173';
const token=()=>randomBytes(32).toString('hex');const event=token(),a=token(),b=token();let calls=0;
async function req(action,participant_token,payload={},event_token=event){if(++calls>12)throw Error('Request cap');const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify({action,event_token,participant_token,payload}),signal:AbortSignal.timeout(15000)});const body=await r.json();console.log(action+' HTTP '+r.status+(typeof body.error==='string'?' '+body.error.replace(/[^a-zA-Z0-9_]/g,'').slice(0,64):''));return {status:r.status,body}}
let created=false;
try{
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
