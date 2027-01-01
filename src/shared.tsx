/// <reference types="vite/client" />
import {MapLink,RestaurantLookup} from './RestaurantLookup'
import {MealQr} from './MealQr'
import {Management} from "./Management"
import {Guide} from "./Guide"
import {version} from '../package.json'
import {useState,useEffect,useRef} from 'react';
import {DateCards} from './DateCards';
import {dateSummary,rankDates,pollBounds,type DateOption} from './datePoll';
import {formatDate,type Choice} from './model';
import {Places} from './Places';
import {runoff,type Poll} from './runoff';
import {deviceToken,endpoint} from './device'
import {Receipt} from './Receipt';
import type {Published} from './check';
type Person={id:string;name:string;partySize?:number|null};

function MealSummary({meal,editing}:{meal:EventData;editing:boolean}){
 const count=meal.participants.reduce((sum,p)=>sum+(p.partySize??0),0)
 return <dl className="meal-summary" aria-label="Meal summary">
  <div>
   <dt>Where</dt>
   <dd>{meal.place||'TBD'}{!editing&&<MapLink id={meal.googleId} label={meal.place}/>}</dd>
  </div>
  <div>
   <dt>When</dt>
   <dd>{formatDate(meal.date)||'TBD'}</dd>
  </div>
  <div>
   <dt>Coming</dt>
   <dd aria-live="polite">{count} {count===1?'person':'people'}</dd>
  </div>
 </dl>
}

function Attendance({people,you,busy,save}:{people:Person[];you:string;busy:boolean;save:(size:number)=>void}){
 const mine=people.find(p=>p.id===you)?.partySize
 const [answer,setAnswer]=useState(mine==null?'':mine?'yes':'no')
 const [count,setCount]=useState(mine||1)
 const [changing,setChanging]=useState(false)
 const size=answer==='yes'?count:0
 return <section className="panel attendance">
  {mine!=null&&!changing?<div className="saved-reply">
   <strong>{mine?'Your party · '+mine:'You declined'}</strong>
   <button disabled={busy} onClick={()=>setChanging(true)}>Change RSVP</button>
  </div>:<form onSubmit={e=>{e.preventDefault();save(size)}}>
   <h2>Are you coming?</h2>
   <div className="rsvp">
    {['Yes','No'].map(label=><button key={label} type="button" disabled={busy}
     aria-pressed={answer===label.toLowerCase()} className={answer===label.toLowerCase()?'primary':'secondary'}
     onClick={()=>setAnswer(label.toLowerCase())}>{label}</button>)}
   </div>
   {answer==='yes'&&<div className="party" role="group" aria-labelledby="party-label">
    <strong id="party-label">Number coming, including you</strong>
    <button type="button" aria-label="Decrease party size" disabled={busy||count<=1} onClick={()=>setCount(count-1)}>−</button>
    <output aria-labelledby="party-label">{count}</output>
    <button type="button" aria-label="Increase party size" disabled={busy||count>=99} onClick={()=>setCount(count+1)}>+</button>
   </div>}
   {answer&&<button className="primary" disabled={busy||size===mine}>Save RSVP</button>}
   {mine!=null&&<button type="button" className="secondary" disabled={busy}
    onClick={()=>{setAnswer(mine?'yes':'no');setCount(mine||1);setChanging(false)}}>Cancel</button>}
  </form>}
  <h2>Participants · {people.length}</h2>
  {people.map(p=><div className="person" key={p.id}>
   <span className="avatar">{p.name.slice(0,1).toUpperCase()}</span>
   <span>{p.name}{p.id===you?' (you)':''}</span>
   <small>{p.partySize==null?'No reply':p.partySize?'Yes · '+p.partySize:'No'}</small>
  </div>)}
 </section>
}
type EventData={googleId?:string;lookupEnabled?:boolean;receipt?:Published;dateVoting:boolean;placeVoting:boolean;places:Poll;id:string;name:string;date:string;place:string;version:number;expires_at:string;you:string;options:DateOption[];participants:Person[]};
type Credential={event:string;participant:string};
type Saved={credential:Credential;data:EventData};
const STORAGE='forkcast.shared.v1', NAME='forkcast.displayName';
export function token(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')}
export function inviteFromHash(hash:string){const m=/^#meal=([a-f0-9]{64})$/.exec(hash);return m?m[1]:''}
export function inviteUrl(event:string){return location.origin+location.pathname+'#meal='+event}
function read():Saved[]{try{const v=JSON.parse(localStorage.getItem(STORAGE)||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function preferred(){try{return localStorage.getItem(NAME)||''}catch{return ''}}
class ApiError extends Error{constructor(public code:string){super(({stage_changed:'This poll is in a different stage. Reload to continue.',duplicate_place:'Already suggested.',places_full:'A meal can have up to 30 suggestions.',invalid_place:'That suggestion changed. Reload and try again.',not_found:'This meal has been closed or expired.',unauthorized:'Your participant identity is no longer valid.',conflict:'Someone changed this meal. Reload before saving again.',rate_limited:'Too many requests. Try again shortly.',invalid_details:'Check the date and restaurant. Dates may be up to 29 days in the past or two years ahead.',invalid_name:'Please enter a valid name.',meal_full:'This meal has reached its participant limit.'} as Record<string,string>)[code]||'Could not contact the meal service. Please retry.')}}
function scanClient(credential:Credential,signal:AbortSignal){
  const device_token=deviceToken();
  async function request(payload:object){
  const r=await fetch(endpoint+'/scan',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.any([signal,AbortSignal.timeout(60000)]),
   body:JSON.stringify({action:'scan',device_token,event_token:credential.event,participant_token:credential.participant,payload})});
  const result=await r.json();
  if(!r.ok)throw Error(r.status===403&&result.error==='disabled'?'scan_disabled':r.status===403&&result.error==='unavailable'?'scan_unavailable':'scan_failed');
  return result;
  }
  async function check(){
   if((await request({})).allowed!==true)throw Error('scan_failed');
  }
  return {check,async send(image:string){
   await check();
   return request({image,id:crypto.randomUUID()});
  }};
}
async function api(action:string,credential:Credential,payload:object={}):Promise<EventData>{const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,event_token:credential.event,participant_token:credential.participant,payload}),signal:AbortSignal.timeout(15000)});const data=await r.json();if(!r.ok||data.error)throw new ApiError(data.error||'server_error');return data}
// Read only the meal fragment. Never navigate to the pasted address.
export function invitationToken(input:string,app:URL){
 try{
  const url=new URL(input.trim());
  const path=(u:URL)=>u.pathname.replace(/\/(index\.html)?$/,'');
  if(url.origin!==app.origin||path(url)!==path(app)||url.username||url.password)return '';
  return inviteFromHash(url.hash);
 }catch{return ''}
}

function JoinByLink({onJoin,onCancel,heading}:{heading:React.RefObject<HTMLHeadingElement|null>;onJoin:(event:string)=>void;onCancel:()=>void}){
 const [link,setLink]=useState('');
 const [invalid,setInvalid]=useState(false);
 return <section className="panel">
  <h1 tabIndex={-1} ref={heading}>Join a meal</h1>
  <p>Copy the invitation from Messages and paste it here. This app remembers meals separately from your browser.</p>
  <form onSubmit={e=>{
   e.preventDefault();
   const event=invitationToken(link,new URL(location.href));
   if(event)onJoin(event);
   else setInvalid(true);
  }}>
   <label>Invitation link<input type="text" inputMode="url" autoCapitalize="none" autoComplete="off"
    spellCheck={false} required value={link} placeholder="Paste the Forkcast link"
    aria-invalid={invalid} onChange={e=>{setLink(e.target.value);setInvalid(false)}}/></label>
   {invalid&&<p role="alert">Paste the complete Forkcast invitation link, including the #meal part.</p>}
   <button className="primary" disabled={!link.trim()}>Continue</button>
   <button className="secondary" type="button" onClick={onCancel}>Cancel</button>
  </form>
 </section>
}

function Invitation({title,url,busy,compact=false}:{title:string,url:string,busy:boolean,compact?:boolean}){
 const details=useRef<HTMLDetailsElement>(null)
 const field=useRef<HTMLInputElement>(null)
 const [feedback,report]=useState('')
 async function send(copyOnly:boolean){
  report('')
  try{
   if(!copyOnly&&navigator.share){
    await navigator.share({title,url})
    return
   }
   await navigator.clipboard.writeText(url)
   report('Link copied.')
  }catch(error){
   if(!copyOnly&&error instanceof Error&&error.name==='AbortError')return
   if(details.current){details.current.hidden=false;details.current.open=true}
   field.current?.focus()
   field.current?.select()
   report('Copy the selected link manually.')
  }
 }
 return <>
  <div className="invite-actions">
   <button className={compact?'secondary':'primary'} disabled={busy} onClick={()=>void send(false)}>Share meal</button>
   <button className="secondary" disabled={busy} onClick={()=>void send(true)}>Copy link</button>
  </div>
  <MealQr title={title} url={url} busy={busy}/>
  <div className="invite-feedback" role="status">{feedback}</div>
  <details hidden={compact} ref={details} className="manage-places">
   <summary>Invitation link</summary>
   <input ref={field} readOnly aria-label="Invitation link" value={url} onFocus={e=>e.target.select()}/>
   <p className="muted">Anyone with this link can join. Only share with your group.</p>
  </details>
 </>
}

export function SharedMeals(){
 const [saved,setSaved]=useState<Saved[]>(read);
 const [active,setActive]=useState('');
 const [invite,setInvite]=useState(()=>inviteFromHash(location.hash));
 const [joining,setJoining]=useState(false);
 const [creating,setCreating]=useState(false);
 const [name,setName]=useState(preferred);
 const [draft,setDraft]=useState({name:'',date:'',place:'',googleId:''});
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [recovery,setRecovery]=useState<'reload'|'retry'>();
 const syncNow=useRef<()=>void>(()=>{});
 function changed(text:string){setRecovery('reload');setMessage(text)}
 const [editing,setEditing]=useState(false)
 const [tab,setTab]=useState<'Overview'|'Dates'|'Places'|'Split'>('Overview');
 const [startTab,setStartTab]=useState<'Overview'|'Split'>('Overview');

 const [inFlight,setInFlight]=useState(0);
 const queue=useRef(Promise.resolve());
 const saving=busy||inFlight>0;
 const lock=useRef(false);
 const pending=useRef<Credential|null>(null);
 const heading=useRef<HTMLHeadingElement>(null)
 const screen=joining?'paste':invite?'join':creating?'create':active||'home'
 const previousScreen=useRef(screen)
 useEffect(()=>{
  if(previousScreen.current!==screen)heading.current?.focus()
  previousScreen.current=screen
 },[screen])
 const current=saved.find(s=>s.credential.event===active);
 function persist(next:Saved[]){localStorage.setItem(STORAGE,JSON.stringify(next));setSaved(next)}
 function remember(entry:Saved){persist([entry,...saved.filter(s=>s.credential.event!==entry.credential.event)])}
 function remove(event:string){persist(saved.filter(s=>s.credential.event!==event));if(active===event)setActive('')}
 function open(entry:Saved,t:typeof tab='Overview'){setEditing(false);setActive(entry.credential.event);setDraft({name:entry.data.name,date:entry.data.date,place:entry.data.place,googleId:entry.data.googleId||''});setTab(t)}
 function clearInvite(){setJoining(false);setInvite('');history.replaceState(null,'',location.pathname+location.search)}
 function fail(e:unknown){
  if(current){
   if(e instanceof ApiError&&['conflict','stage_changed','invalid_place'].includes(e.code))setRecovery('reload')
   else if(!(e instanceof ApiError)||e.code==='server_error')setRecovery('retry')
  }
  setMessage(e instanceof ApiError?e.message:'Connection or local storage error. Please retry.')
 }
 async function run(work:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setRecovery(undefined);setMessage('');try{await work()}catch(e){fail(e)}finally{lock.current=false;setBusy(false)}}
 async function refresh(entry:Saved,show=true){try{const data=await api('get',entry.credential);const next={credential:entry.credential,data};remember(next);if(show)setDraft({name:data.name,date:data.date,place:data.place,googleId:data.googleId||''});else open(next);if(show){setMessage('Meal refreshed.')}}catch(e){if(e instanceof ApiError&&e.code==='not_found')remove(entry.credential.event);throw e}}
 useEffect(()=>{const handler=()=>{setJoining(false);setInvite(inviteFromHash(location.hash));setCreating(false);pending.current=null};window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler)},[]);
 useEffect(()=>{if(!invite)return;const entry=saved.find(s=>s.credential.event===invite);if(entry){clearInvite();void run(()=>refresh(entry,false))}},[invite]);
 function start(t:'Overview'|'Split'){pending.current=null;setStartTab(t);setCreating(true);setActive('');setMessage('')}
 async function submit(){
  const display=name.trim()
  if(!display)return
  await run(async()=>{
   const credential=pending.current??{event:invite||token(),participant:token()}
   pending.current=credential
   let data:EventData
   try{
    data=await api(invite?'join':'create',credential,{
     display_name:display,name:'New Meal — '+new Date().toLocaleDateString(undefined,{month:'short',day:'numeric'})
    })
   }catch(error){
    // A dropped response can follow a committed write. Only read back
    // this participant. Never create a second identity or replay a scan.
    if(error instanceof ApiError)throw error
    if(pending.current!==credential)return
    setMessage('Connection interrupted. Checking whether your meal was saved…')
    try{data=await api('get',credential)}catch{throw error}
   }
   const entry={credential,data}
   remember(entry)
   if(pending.current!==credential)return
   try{localStorage.setItem(NAME,display)}catch{/* The meal is already saved. */}
   pending.current=null
   setMessage('')
   setCreating(false)
   clearInvite()
   open(entry,invite?'Overview':startTab)
  })
 }
 // Order snapshot responses while allowing independent cards to enqueue saves.
 function poll(date:string,choice?:Choice){
  if(!current)throw new Error('Reopen this meal.');
  const entry=current;
  setInFlight(n=>n+1);
  setMessage('');
  const request=queue.current.then(async()=>{
   try{
    const data=await api(choice?'vote':'propose',entry.credential,choice?{date,choice}:{date});
    // Keep the details snapshot and its version together until an explicit refresh.
    // In particular, a ballot response must never rebase a stale details draft.
    const next={...entry,data:{...entry.data,options:data.options,places:data.places,participants:data.participants}};
    remember(next);
    if(data.version!==entry.data.version)changed('Meal details changed.');
   }catch(e){
    if(e instanceof ApiError&&e.code==='not_found')remove(entry.credential.event);
    fail(e);
    throw new Error(e instanceof ApiError?e.message:'Save unconfirmed. Try again.');
   }finally{setInFlight(n=>n-1)}
  });
  queue.current=request.catch(()=>{});
  return request;
 }
 const [splitOffline,setSplitOffline]=useState(false)
 function mergeSplit(entry:Saved,data:EventData){
  if(entry.data.id!==data.id)return
  remember({...entry,data:{...entry.data,receipt:data.receipt,participants:data.participants}})
  setSplitOffline(false)
 }
 const details=current&&{name:current.data.name,date:current.data.date,place:current.data.place,googleId:current.data.googleId||''};
 const dirty=JSON.stringify(draft)!==JSON.stringify(details);
 const [pollOffline,setPollOffline]=useState(false)
 useEffect(()=>{
  setRecovery(undefined);setPollOffline(false);setSplitOffline(false)
 },[active])
 // Never advance a dirty editor's version behind the user's back.
 useEffect(()=>{
  if(!current||saving||invite||creating||joining)return
  const entry=current
  let cancelled=false,reading=false
  async function sync(){
   if(reading||document.hidden||lock.current)return
   reading=true
   try{
    const data=await api('get',entry.credential)
    if(cancelled||lock.current)return
    if(recovery==='retry'||(!dirty&&tab!=='Split'&&recovery==='reload')){
     setRecovery(undefined);setMessage('')
    }
    if(tab!=='Split'){
     setPollOffline(false)
     if(dirty){
      const {options,places,participants}=data
      const merged={...entry.data,options,places,participants}
      if(JSON.stringify(merged)!==JSON.stringify(entry.data))remember({...entry,data:merged})
      if(data.version!==entry.data.version)changed('Meal details changed. Your edits are still here.')
     }else if(JSON.stringify(data)!==JSON.stringify(entry.data)){
      remember({...entry,data})
      setDraft({name:data.name,date:data.date,place:data.place,googleId:data.googleId||''})
     }
     return
    }
    if(JSON.stringify([data.receipt,data.participants])!==JSON.stringify([entry.data.receipt,entry.data.participants]))mergeSplit(entry,data)
    else setSplitOffline(false)
   }catch(error){
    if(cancelled||lock.current)return
    if(error instanceof ApiError&&error.code==='not_found'){remove(entry.credential.event);fail(error)}
    else if(tab==='Split')setSplitOffline(true)
    else setPollOffline(true)
   }finally{reading=false}
  }
  syncNow.current=sync
  if(tab==='Split')void sync()
  window.addEventListener('online',sync)
  const timer=setInterval(sync,10000)
  document.addEventListener('visibilitychange',sync)
  return ()=>{cancelled=true;syncNow.current=()=>{};window.removeEventListener('online',sync);clearInterval(timer);document.removeEventListener('visibilitychange',sync)}
 },[current,tab,saving,invite,creating,joining,dirty,recovery])
 async function mutateCheck(action:'claim'|'splitItems',payload:object){
  if(!current?.data.receipt||lock.current||saving)throw Error('Wait for the current save.')
  const version=current.data.receipt.version
  lock.current=true;setBusy(true)
  try{
   const data=await api(action,current.credential,{version,...payload})
   mergeSplit(current,data)
  }catch(error){
   const code=error instanceof ApiError?error.code:''
   try{mergeSplit(current,await api('get',current.credential))}
   catch{setSplitOffline(true);throw Error('Could not verify this change. Reconnect and retry.')}
   throw Error(code==='claimed'?(action==='claim'?'That item was just claimed.':'An item has been claimed. Check the latest items before splitting.'):code==='conflict'?'The check changed. Review the refreshed quantities.':'Save uncertain. Check your refreshed items.')
  }finally{lock.current=false;setBusy(false)}
 }
 function changeStage(tool:'dates'|'places',voting:boolean){
  if(!current||saving)return;
  if(dirty){setMessage('Save or discard your Overview edits before changing stages.');return}
  const action=voting?'Start voting':'Reopen suggestions';
  if(!confirm(action+' for everyone? Existing votes will be kept.'))return;
  void run(async()=>{
   const data=await api('stage',current.credential,{tool,voting,version:current.data.version});
   remember({...current,data});
   setMessage(voting?'Voting started for everyone.':'Suggestions reopened for everyone.');
  });
 }
 async function changePlaces(action:string,payload:object){
  if(!current||saving)return false;
  let saved=false;
  await run(async()=>{
   try{
    const data=await api(action,current.credential,payload);
    remember({...current,data:{...current.data,places:data.places,participants:data.participants,options:data.options}});
    saved=true;
    if(data.version!==current.data.version)changed('Saved. Meal details changed.')
    else setMessage(
      action==='rank'?'Ranking saved.':action==='suggest'?'Restaurant added.':'Suggestion removed.');
   }catch(error){
    if(error instanceof ApiError&&error.code==='not_found')remove(current.credential.event);
    throw error;
   }
  });
  return saved;
 }
 async function save(date?:string,place?:string,googleId=''){if(!current||!details||saving)return;
 const patch=place!==undefined?{...details,place,googleId}:date!==undefined?{...details,date}:undefined;
 if(place===''&&details.place&&!confirm('Unconfirm the restaurant for everyone? Rankings will be kept.'))return;
 if(patch&&dirty&&!confirm('Discard unsaved edits and update this meal?'))return;
 if((patch??draft).date===''&&details.date&&!confirm('Unconfirm the date for everyone? Votes stay saved. Meals without a date expire 30 days after creation, which may be immediately for older meals.'))return;
 await run(async()=>{const data=await api('update',current.credential,{...(patch??draft),version:current.data.version});const entry={credential:current.credential,data};remember(entry);setDraft({name:data.name,date:data.date,place:data.place,googleId:data.googleId||''});setMessage('Saved for everyone.')})}
 function refreshApp(){
  if(saving)return;
  if(!navigator.onLine){setMessage('Reconnect to refresh Forkcast.');return}
  if((current||creating||invite||joining)&&!confirm('Reload Forkcast? Saved meals stay on this device. Unsaved changes will be discarded.'))return;
  const url=new URL(location.href);
  url.searchParams.set('refresh',Date.now().toString());
  location.replace(url.href);
 }
 function reloadMeal(){
  if(!current||saving||(dirty&&!confirm('Discard unsaved Overview changes and reload this meal?')))return
  void run(async()=>{
   await refresh(current)
   setPollOffline(false);setSplitOffline(false)
  })
 }
 function retrySync(){
  syncNow.current()
 }
 const offline=tab==='Split'?splitOffline:pollOffline
 const mealControls=current&&<>
 <p className="muted">Expires {new Date(current.data.expires_at).toLocaleDateString()}</p><button className="danger" disabled={saving} onClick={()=>{if(confirm('Close this meal for everyone? This permanently deletes its shared data.'))void run(async()=>{await api('close',current.credential);remove(current.credential.event);setMessage('Meal closed for everyone.')})}}>Close and delete meal</button>
 </>
 return <main><header><button className="brand" disabled={saving} onClick={()=>{setActive('');setCreating(false);clearInvite();setMessage('')}}>Forkcast<span>✦</span></button><div className="app-version"><span className="version">v{version}</span><button disabled={saving} onClick={refreshApp}>↻ Refresh app</button></div></header>
 <Management endpoint={endpoint} home={!current&&!creating&&!joining&&!invite}/>

 {saving&&current&&tab==='Places'?<p role="status" className="panel places-status">Saving or refreshing…</p>:message&&<p role="status" className={current&&tab==="Places"?"panel places-status":"panel"}>{message}</p>}
 {joining?<JoinByLink heading={heading} onCancel={()=>setJoining(false)} onJoin={event=>{
   pending.current=null;
   setJoining(false);
   setInvite(event);
 }}/> :invite||creating?<section className="panel"><h1 tabIndex={-1} ref={heading}>{invite?'Join a meal':'Create a shared meal'}</h1><p>Enter your display name. No account required.</p><form onSubmit={e=>{e.preventDefault();void submit()}}><label>Your name<input autoComplete="given-name" value={name} onChange={e=>setName(e.target.value)} required maxLength={60}/></label><button className="primary" disabled={saving||!name.trim()}>{busy?'Connecting…':invite?'Join meal':'Create meal'}</button></form><button className="secondary" disabled={saving} onClick={()=>{setCreating(false);clearInvite();pending.current=null}}>Cancel</button></section>:current?<><button className="textbutton" disabled={saving} onClick={()=>{setActive('');setMessage('')}}>← Home</button><h1 tabIndex={-1} ref={heading}>{current.data.name}</h1>{tab!=='Overview'&&<p className="muted">{[formatDate(current.data.date),current.data.place].filter(Boolean).join(' · ')||'No date or place confirmed'}</p>}
 <nav aria-label="Meal tools">{(['Overview','Dates','Places','Split'] as const).map(t=><button key={t} disabled={saving} className={tab===t?'active':''} aria-current={tab===t?'page':undefined} onClick={()=>setTab(t)}>{t}</button>)}</nav>
 {offline&&<p role="status">Updates paused. Retrying automatically…</p>}
 {recovery==='reload'&&<button className="secondary" disabled={saving} onClick={reloadMeal}>Reload meal</button>}
 {(offline||recovery==='retry')&&<button className="secondary" disabled={saving} onClick={retrySync}>Retry sync</button>}
 {tab==='Overview'?<><MealSummary meal={current.data} editing={editing}/>
 <button className="secondary edit-toggle" aria-expanded={editing} aria-controls="meal-details" disabled={saving}
  onClick={()=>setEditing(!editing)}>{editing?'Hide meal details':'Edit meal details'}</button>
 {!editing&&dirty&&<p className="muted">Unsaved meal details</p>}
 <section id="meal-details" className="panel" hidden={!editing}>{editing&&<form onSubmit={e=>{e.preventDefault();void save()}}><label>Meal name<input required maxLength={80} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label className="confirm-label">Confirmed date<input type="date" {...pollBounds()} value={draft.date} onChange={e=>setDraft({...draft,date:e.target.value})}/></label>
 <RestaurantLookup key={current.data.id} auth={current.data.lookupEnabled?current.credential:undefined} busy={saving}
 label={draft.place} id={draft.googleId} link={(id,name)=>setDraft({...draft,place:name,googleId:id||''})}/>
 <button className="primary" disabled={saving}>Save details</button></form>}</section>{!current.data.date&&current.data.dateVoting&&!!current.data.options?.length&&<p className="panel">Dates · {dateSummary(rankDates(current.data.options)).summary}</p>}{!current.data.place&&current.data.placeVoting&&!!current.data.places?.options.length&&<p className="panel place-summary">Places · {runoff(current.data.places).summary}</p>}
 <Attendance key={JSON.stringify([current.data.id,current.data.participants.find(p=>p.id===current.data.you)?.partySize])}
  people={current.data.participants} you={current.data.you} busy={saving}
  save={size=>void run(async()=>{
   const {participants}=await api('rsvp',current.credential,{size})
   remember({...current,data:{...current.data,participants}})
   setMessage('RSVP saved.')
  })}/>
 <Invitation key={current.data.id} title={current.data.name} url={inviteUrl(current.credential.event)} busy={saving}/></>:tab==='Places'&&current.data.places?<Places auth={current.data.lookupEnabled?current.credential:undefined} googleId={current.data.googleId} key={JSON.stringify([current.data.id,current.data.placeVoting,current.data.place])} voting={current.data.placeVoting} stage={v=>changeStage('places',v)} poll={current.data.places} place={current.data.place} busy={saving} change={changePlaces} select={(place,id)=>void save(undefined,place,id)}/>:tab==='Dates'&&current.data.options?<DateCards key={JSON.stringify([current.data.id,current.data.dateVoting,current.data.date])} voting={current.data.dateVoting} stage={v=>changeStage('dates',v)} meal={current.data} busy={busy} pending={inFlight>0} save={poll} confirm={date=>void save(date)}/>:null}
 <div hidden={tab!=='Split'}><Receipt active={tab==='Split'} mealControls={mealControls} key={current.data.id}
 invitation={tab==='Split'&&<Invitation compact title={current.data.name} url={inviteUrl(current.credential.event)} busy={saving}/>} receipt={current.data.receipt} actor={current.data.you} busy={saving}
 people={current.data.participants} change={(line,previous,qty)=>mutateCheck('claim',{line,previous,qty})}
 split={(version,splits)=>mutateCheck('splitItems',{version,splits})} offline={splitOffline}
 publish={async(version,bill,tip,replace,release)=>{
  let done=false,changed=false;
  await run(async()=>{
   try{
    const data=await api('publishReceipt',current.credential,{version,bill,tip,replace,release});
    if(!data.receipt)throw Error();
    mergeSplit(current,data)
    done=true;
   }catch(error){
    if(error instanceof ApiError&&error.code==='confirm_release'){
     mergeSplit(current,await api('get',current.credential))
     changed=true
    }else throw error
   }
  });
  if(!done&&!changed)throw Error();
  return done
 }}
 checkAccess={()=>scanClient(current.credential,AbortSignal.timeout(12000)).check()}
 scan={(image,signal)=>scanClient(current.credential,signal).send(image)}/></div>
 {tab!=='Split'&&mealControls}</>:<>
 <section className="hero"><div className="home-help"><Guide/></div><p className="eyebrow">GOOD FOOD. GOOD COMPANY.</p><h1 tabIndex={-1} ref={heading}>Make a meal of it.</h1><p>Create a meal and invite friends with a link.</p><button className="primary" disabled={saving} onClick={()=>start('Overview')}>＋ Create meal</button><button className="secondary" disabled={saving} onClick={()=>{setMessage('');setJoining(true)}}>Join a meal</button><button className="secondary" disabled={saving} onClick={()=>start('Split')}>Split a check</button></section><h2>Your shared meals</h2>{!saved.length&&<p className="muted">No shared meals yet.</p>}{saved.map(s=><button className="meal" disabled={saving} key={s.credential.event} onClick={()=>void run(()=>refresh(s,false))}><strong>{s.data.name}</strong><span>{[formatDate(s.data.date),s.data.place].filter(Boolean).join(' · ')||'Planning in progress'}</span><b>›</b></button>)}</>}
 <footer>Forkcast · A little easier together.</footer></main>
}
