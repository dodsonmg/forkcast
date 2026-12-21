import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';

const token=()=>randomBytes(32).toString('hex');
const [event,other,a,b,c]=Array.from({length:5},token);
const day=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
const date=day(10);
async function call(action,participant_token,payload={},status=200,event_token=event){
 const r=await fetch('http://127.0.0.1:54321/functions/v1/meal',{
  method:'POST',headers:{'Content-Type':'application/json',Origin:'http://127.0.0.1:4173'},
  body:JSON.stringify({action,participant_token,event_token,payload}),signal:AbortSignal.timeout(15000)
 });
 assert.ok([status].flat().includes(r.status),action+' returned '+r.status);
 return r.json();
}
try {
 const first=await call('create',a,{name:'Poll',display_name:'A'});
 const second=await call('join',b,{display_name:'B'});
 await call('create',c,{name:'Other',display_name:'C'},200,other);
 await Promise.all([a,b].map(p=>call('propose',p,{date})));
 const state=await call('propose',b,{date:day(12)});
 assert.deepEqual(state.options,[{date,votes:[]},{date:day(12),votes:[]}]);
 for(const invalid of ['2028-02-31','tomorrow',day(731),day(-30),null])await call('propose',a,{date:invalid},400);
 const yes={date,choice:'Yes'};
 await call('vote',undefined,yes,400);
 await call('vote','bad',yes,400);
 await call('vote',c,yes,403);
 await call('propose',c,{date},403);
 await call('vote',c,yes,400,other);
 await call('vote',a,{...yes,participantId:second.you},400);
 await call('vote',a,{date,choice:'yes'},400);
 await call('vote',a,{date,choice:'x'.repeat(8300)},413);
 const details={date,name:'Poll',place:'Cafe',version:first.version};
 await Promise.all([call('vote',a,yes),call('vote',b,{date,choice:'Maybe'}),call('update',b,details)]);
 const saved=await call('get',a);
 assert.equal(saved.date,date);
 assert.equal(saved.version,2);
 const votes=s=>Object.fromEntries(s.options[0].votes.map(v=>[v.participantId,v.choice]));
 assert.deepEqual(votes(saved),{[first.you]:'Yes',[second.you]:'Maybe'});
 const edited=await call('vote',a,{date,choice:'No'});
 assert.equal(edited.place,'Cafe');
 assert.equal(edited.options[0].votes.length,2);
 assert.deepEqual(votes(edited),{[first.you]:'No',[second.you]:'Maybe'});
 await call('update',a,details,409);
 const add=async(p,name)=>call('suggest',p,{name});
 const rank=(p,...ids)=>call('rank',p,{ids});
 await Promise.all([add(a,'Garden'),add(b,'Cafe')]);
 await call('suggest',b,{name:'  cafe  '},400);
 await call('suggest',b,{name:' '},400);
 const [cafe,garden]=(await call('get',a)).places.options.map(o=>o.id);
 const ids=[garden,cafe];
 await Promise.all([rank(a,...ids),rank(b,cafe)]);
 await call('rank',a,{ids:[cafe,cafe]},400);
 await call('rank',a,{ids,participantId:second.you},400);
 await call('rank',c,{ids},403);
 await call('rank',c,{ids},400,other);
 await call('removePlace',c,{id:cafe},400,other);
 await call('removePlace',c,{id:cafe},403);
 const check=await call('get',a);
 assert.deepEqual(check.places.mine,ids);
 assert.equal(check.places.ballots.length,2);
 assert.deepEqual((await call('get',b)).places.mine,[cafe]);
 assert.deepEqual(check.options,edited.options);
 assert.equal(check.place,'Cafe');
 assert.equal(check.date,date);
 assert.equal(check.version,edited.version);
 const removed=await call('removePlace',b,{id:cafe});
 assert.deepEqual(removed.places.ballots,[[garden]]);
 assert.equal(removed.place,'Cafe');
 await call('rank',a,{ids},400);
 assert.deepEqual((await rank(a)).places.ballots,[]);
 await rank(a,garden);
 await call('close',a);
 await call('rank',a,{ids},404);
 await call('vote',b,yes,404);
 console.log('Poll integration passed');
} finally {
 await Promise.all([call('close',c,{},[200,404],other),call('close',a,{},[200,404])]);
}
