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
 const denied=await fetch('http://127.0.0.1:54321/functions/v1/meal/scan',{
  method:'POST',headers:{'Content-Type':'application/json',Origin:'http://127.0.0.1:4173'},
  body:JSON.stringify({action:'scan',event_token:event,participant_token:a,payload:{}})
 });
 assert.equal(denied.status,403);
 assert.deepEqual(await denied.json(),{error:'disabled'});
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
 await call('vote',c,yes,409,other);
 const stage=(p,tool,voting,version,status=200)=>call('stage',p,{tool,voting,version},status);
 await stage(c,'dates',true,1,403);
 await stage(a,'places',true,1,409);
 await call('vote',a,yes,409);
 await stage(b,'dates',true,1);
 await stage(a,'dates',false,1,409);
 await call('propose',a,{date:day(20)},409);
 await call('vote',a,{...yes,participantId:second.you},400);
 await call('vote',a,{date,choice:'yes'},400);
 await call('vote',a,{date,choice:'x'.repeat(8300)},413);
 const details={date:'',name:'Poll',place:'Cafe',version:2};
 await Promise.all([call('vote',a,yes),call('vote',b,{date,choice:'Maybe'}),call('update',b,details)]);
 const saved=await call('get',a);
 assert.equal(saved.date,'');
 assert.equal(saved.version,3);
 const votes=s=>Object.fromEntries(s.options[0].votes.map(v=>[v.participantId,v.choice]));
 assert.deepEqual(votes(saved),{[first.you]:'Yes',[second.you]:'Maybe'});
 const edited=await call('vote',a,{date,choice:'No'});
 assert.equal(edited.place,'Cafe');
 assert.equal(edited.options[0].votes.length,2);
 assert.deepEqual(votes(edited),{[first.you]:'No',[second.you]:'Maybe'});
 await call('update',a,details,409);
 const confirmed=await call('update',a,{...details,date,place:'',version:3});
 assert.equal(confirmed.date,date);
 await call('vote',a,yes,409);
 await stage(b,'dates',false,4,409);
 const add=async(p,name)=>call('suggest',p,{name});
 const rank=(p,...ids)=>call('rank',p,{ids});
 await Promise.all([add(a,'Garden'),call('suggest',b,{name:'Cafe',googleId:'ChIJ_test'})]);
 assert.equal((await call('suggest',a,{name:'Short alias',googleId:'ChIJ_test'},400)).error,'duplicate_place');
 const race=await Promise.all(["Ruthie's all","Ruthie's"].map(name=>
   call('suggest',c,{name,googleId:'ChIJ_test'},[200,400],other)));
 assert.equal(race.filter(r=>r.error==='duplicate_place').length,1);
 assert.equal((await call('get',c,{},200,other)).places.options.length,1);
 await call('suggest',b,{name:'  cafe  '},400);
 await call('suggest',b,{name:' '},400);
 const [cafe,garden]=(await call('get',a)).places.options.map(o=>o.id);
 assert.equal((await call('get',a)).places.links[cafe],'ChIJ_test');
 await call('lookup',a,{input:'Cafe'},403);
 const ids=[garden,cafe];
 await call('rank',b,{ids},409);
 await stage(a,'places',true,4);
 await call('suggest',b,{name:'Late'},409);
 await call('removePlace',a,{id:cafe},409);
 await Promise.all([rank(a,...ids),rank(b,cafe)]);
 await call('rank',a,{ids:[cafe,cafe]},400);
 await call('rank',a,{ids,participantId:second.you},400);
 await call('rank',c,{ids},403);
 await call('rank',c,{ids},409,other);
 await call('removePlace',c,{id:cafe},400,other);
 await call('removePlace',c,{id:cafe},403);
 const check=await call('get',a);
 assert.deepEqual(check.places.mine,ids);
 assert.equal(check.places.ballots.length,2);
 assert.deepEqual((await call('get',b)).places.mine,[cafe]);
 assert.deepEqual(check.options,edited.options);
 assert.equal(check.place,'');
 assert.equal(check.date,date);
 assert.equal(check.version,5);
 const both=await call('update',b,{...details,date,version:5});
 assert.equal(both.place,'Cafe');
 await call('rank',a,{ids:[]},409);
 const reopened=await call('update',a,{...details,place:'',version:6});
 assert.ok(reopened.dateVoting&&reopened.placeVoting);
 assert.deepEqual(reopened.options,edited.options);
 assert.deepEqual(reopened.places.mine,ids);
 await stage(b,'places',false,7);
 await call('rank',a,{ids},409);
 const removed=await call('removePlace',b,{id:cafe});
 assert.deepEqual(removed.places.ballots,[[garden]]);
 assert.equal(removed.place,'');
 await stage(a,'places',true,8);
 await call('rank',a,{ids},400);
 assert.deepEqual((await rank(a)).places.ballots,[]);
 await rank(a,garden);
 const line={id:crypto.randomUUID(),name:'Soup',qty:2,unit:300,gross:600,discount:100};
 const bill={items:[line],subtotal:500,discount:0,taxIncluded:false,tax:25,service:0,gratuity:0,total:525};
 const payload={bill,version:0};
 const publish='publishReceipt';
 await call(publish,a,{...payload,bill:{...bill,total:526}},400);
 await call(publish,a,{...payload,bill:{...bill,image:'private'}},400);
 await call(publish,c,payload,403);
 const pair=await Promise.all([a,b].map(x=>call(publish,x,payload,[200,409])));
 assert.equal(pair.filter(r=>r.error==='conflict').length,1);
 const [owner,reader]=pair[0].error?[b,a]:[a,b];
 assert.deepEqual((await call('get',reader)).receipt.bill,bill);
 await call(publish,reader,{bill,version:1},409);
 await call(publish,owner,payload,409);
 assert.equal((await call(publish,owner,{bill,version:1})).receipt.version,2);
 const replacement={...bill,items:[{...line,id:crypto.randomUUID(),name:'Replacement'}]};
 await call(publish,reader,{bill:replacement,version:2},409);
 await call(publish,owner,{bill:replacement,version:1},409);
 assert.deepEqual((await call('get',reader)).receipt.bill,bill);
 assert.equal((await call(publish,owner,{bill:replacement,version:2})).receipt.version,3);
 assert.deepEqual((await call('get',reader)).receipt.bill,replacement);
 assert.equal((await call('get',c,{},200,other)).receipt,null);
 await call('close',a);
 await call(publish,owner,payload,404);
 await call('rank',a,{ids},404);
 await call('vote',b,yes,404);
 console.log('Poll integration passed');
} finally {
 await Promise.all([call('close',c,{},[200,404],other),call('close',a,{},[200,404])]);
}
