import {endpoint} from './device'
import {Redeem} from './Management'
import {Guide} from "./Guide"
import {EntryInput} from './EntryInput'
import {useState,useEffect,useRef,useCallback} from 'react'
import {totals,valid,type Bill} from '../supabase/functions/meal/receipt'
import {Claims,EvenSplit,TipInput,type Change,type People} from './Claims'
import {noTip,tipCents} from './allocation'
import {combineItems} from './check'
import {approvalId} from './device'
import {bill,rowErrors,draft,money,cents,row,fields,readScan,type Published,type Scan,type Row} from './check'

type Props={active:boolean,mealControls:React.ReactNode,invitation:React.ReactNode,people:People,change:Change,split:(version:number,splits:Record<string,number>)=>Promise<void>,offline:boolean,receipt?:Published,actor:string,busy:boolean,publish:(version:number,b:Bill,tip:number,replace:boolean,release:boolean)=>Promise<boolean>,checkAccess:()=>Promise<void>,scan:(image:string,signal:AbortSignal)=>Promise<Scan>}
function Summary({b}:{b:Bill}){
 return <section className="panel"><h3>Shared check · USD</h3>
 {b.items.map(i=><p key={i.id}>{i.qty} × {i.name} · ${money(i.unit)} each {i.discount>0&&<>− ${money(i.discount)}</>} <strong>${money(i.gross-i.discount)}</strong></p>)}
 <hr/>{(Object.keys(fields) as (keyof typeof fields)[]).map(k=><p key={k}>{fields[k]} {k==='tax'&&b.taxIncluded?'(included)':''} · ${money(b[k])}</p>)}</section>
}
function Trim({image,apply,disabled}:{image:string,apply:(s:string)=>void,disabled:boolean}){
 const [top,start]=useState(0),[bottom,end]=useState(0)
 const ref=useRef<HTMLImageElement>(null)
 function crop(){
  const img=ref.current!
  const c=document.createElement('canvas')
  c.width=img.naturalWidth
  c.height=Math.max(1,Math.floor(img.naturalHeight*(100-top-bottom)/100))
  c.getContext('2d')!.drawImage(img,0,-Math.round(img.naturalHeight*top/100))
  apply(c.toDataURL('image/jpeg',.85))
 }
 return <div><p>Trim header and footer locally</p>
 <div className="crop"><img ref={ref} src={image} alt="Trim preview"/>
 <div style={{top:0,height:top+'%'}}/><div style={{bottom:0,height:bottom+'%'}}/></div>
 <label>Remove top · {top}%<input type="range" min={0} max={90-bottom} value={top} onChange={e=>start(+e.target.value)}/></label>
 <label>Remove bottom · {bottom}%<input type="range" min={0} max={90-top} value={bottom} onChange={e=>end(+e.target.value)}/></label>
 <button disabled={disabled||top+bottom===0} onClick={crop}>Apply trim</button>
 </div>
}
async function prepare(file:File){
 if(!file.type.startsWith('image/')||file.size>16000000)throw Error()
 const image=await createImageBitmap(file,{imageOrientation:'from-image'})
 try{
  const scale=Math.min(1,2048/Math.max(image.width,image.height))
  const c=document.createElement('canvas')
  c.width=Math.round(image.width*scale);c.height=Math.round(image.height*scale)
  c.getContext('2d')!.drawImage(image,0,0,c.width,c.height)
  const jpeg=c.toDataURL('image/jpeg',.85)
  if(jpeg.length>2000000||!jpeg.startsWith('data:image/jpeg'))throw Error()
  return jpeg
 }finally{image.close()}
}
const accessMessages={
 checking:'Checking access…',
 allowed:'Approved for this meal. Spending limits still apply.',
 disabled:'Scanning is switched off for everyone.',
 denied:'No active scan permission for this meal. Ask the operator to check your approval.',
 error:'Could not check access. Check your connection and try again.'
}
function accessFailure(error:unknown){
 const reason=error instanceof Error?error.message:''
 return reason==='scan_disabled'?'disabled':reason==='scan_unavailable'?'denied':'error'
}
function useScanAccess(visible:boolean,check:Props['checkAccess']){
 const [status,report]=useState<keyof typeof accessMessages>('checking')
 const latest=useRef(check),sequence=useRef(0)
 useEffect(()=>{latest.current=check},[check])
 const verify=useCallback(async()=>{
  const id=++sequence.current
  report('checking')
  try{
   await latest.current()
   if(sequence.current===id)report('allowed')
  }catch(error){
   if(sequence.current===id)report(accessFailure(error))
  }
 },[])
 useEffect(()=>{
  if(!visible){report('checking');return}
  void verify()
  window.addEventListener('forkcast-scan-access-changed',verify)
  return ()=>{
   sequence.current++
   window.removeEventListener('forkcast-scan-access-changed',verify)
  }
 },[visible,verify])
 return {status,verify,onFailure(error:unknown){
  const failure=accessFailure(error)
  if(failure!=='error'){sequence.current++;report(failure)}
 }}
}
function Access({actor,status,verify}:{actor:string}&ReturnType<typeof useScanAccess>){
 const [id,show]=useState<string|null>()
 return <details onToggle={e=>{
  if(e.currentTarget.open)void approvalId().then(show).catch(()=>show(null))
 }}><summary>Scan access</summary>
 <p>Check permission without sending a photo or using a scan.</p>
 <button type="button" className="secondary" disabled={status==='checking'} onClick={verify}>Check scan access</button>
 <p role="status">{accessMessages[status]}</p>
 <p>Ask the person who runs Forkcast for a private scan link. Open it here or paste it below. You can also <a href="https://github.com/dodsonmg/forkcast/blob/main/docs/self-hosting.md" target="_blank" rel="noopener noreferrer">host your own Forkcast with scanning</a>.</p>
 <p>App updates keep your approval. Safari and the Home Screen app may need separate approvals. Use the browser where you plan to scan.</p>
 <details><summary>Use a private scan link</summary><Redeem endpoint={endpoint}/></details>
 <p>Send this approval ID privately to the operator to request scanning across meals in this browser. Clearing site data resets it.</p>
 <code className="approval">{id===undefined?'Loading…':id??'Device storage unavailable'}</code>
 {id&&<button className="secondary" type="button" onClick={async()=>{
  try{await navigator.clipboard.writeText(id);alert('Approval ID copied.')}
  catch{alert('Select the approval ID to copy it manually.')}
 }}>Copy approval ID</button>}
 <p>For this meal only</p><code className="actor">{actor}</code>
 </details>
}

function ItemEditor({item,index,scanned,update,remove}:{
 item:Row,index:number,scanned:boolean,update:(item:Row,k:keyof Row,value:string)=>void,remove:()=>void
}){
 const errors=rowErrors(item)
 const invalid=Object.keys(errors).length>0
 const [open,toggle]=useState(invalid)
 const amount=money(cents(item.gross)-cents(item.discount))
 const modifier=scanned&&(!item.gross.trim()||/^(?:[+]|large\b|extra\b|add[- ]|upgrade\b)/i.test(item.name.trim()))
 return <details className="receipt-item" open={open} onToggle={e=>toggle(e.currentTarget.open)}>
 <summary><span>{item.qty||'?'} × {item.name||'New item'}</span>
 <strong>{invalid?'Check row': '$'+amount}</strong></summary>
 {modifier&&<p>Possible extra. If its cost is already in another item, remove this row. Otherwise enter only the extra cost.</p>}
 <div className="line">
 {(['name','qty','unit','gross','discount'] as const).map((k,j)=>{
  const label=['Item','Qty','Unit price','Line price','Discount'][j]
  return <label key={k}>{label}
   <EntryInput required zeroDefault={k==='discount'} aria-label={label} aria-invalid={!!errors[k]} aria-describedby={errors[k]?item.id+k:undefined} inputMode={j===0?'text':j===1?'numeric':'decimal'} maxLength={j===0?80:12} value={item[k]} onValue={value=>update(item,k,value)}/>
   {errors[k]&&<small id={item.id+k}>{errors[k]}</small>}
  </label>
 })}
 <button className="secondary" type="button" onClick={remove}>Remove {index+1}</button>
 </div></details>
}

export function Receipt({active,mealControls,invitation,receipt,actor,busy,publish,scan,checkAccess,change,split,people,offline}:Props){
 const [tipInput,setTip]=useState(noTip)
 const [d,set]=useState(draft),[version,edit]=useState<number|null>(null)
 const [replacement,replace]=useState<number|null>(null)
 const picker=useRef<HTMLInputElement>(null)
 const [image,preview]=useState(''),[zoom,enlarge]=useState(false)
 const [trimming,trim]=useState(false)
 const [working,wait]=useState(false),[notice,say]=useState('')
 const [inviting,setInviting]=useState(false)
 const showScanner=(!receipt||replacement!==null)&&version===null
 const access=useScanAccess(active&&showScanner,checkAccess)
 const approved=access.status==='allowed'
 useEffect(()=>{if(!active)setInviting(false)},[active])
 const [source,flag]=useState<Scan>()
 const controller=useRef<AbortController|null>(null)
 useEffect(()=>()=>controller.current?.abort(),[])
 const b=bill(d),t=totals(b)
 const base=b.subtotal-(b.taxIncluded?b.tax:0)
 const tip=tipCents(tipInput,base)
 const canPublish=valid(b)&&Number.isSafeInteger(tip)&&base>=0&&(b.subtotal>0||b.total+tip===0)
 const printedSubtotal=t.subtotal+(d.serviceInSubtotal?b.service:0)
 const serviceMatches=!d.serviceInSubtotal&&b.service>0&&b.subtotal===t.subtotal+b.service
 const stale=(receipt?.version??0)!==version
 function discard(){
  setTip(noTip);replace(null);edit(null);trim(false);preview('');enlarge(false);flag(undefined);say('');set(draft())
 }
 async function recognize(){
  const c=new AbortController();controller.current=c;wait(true);say('')
  try{
   const s=await scan(image,c.signal)
   if(c.signal.aborted)return
   set(readScan(s));flag(s);edit(replacement??0)
  }catch(error){access.onFailure(error);say(error instanceof Error&&error.message==='scan_disabled'?'Scanning is disabled. Your photo stayed on this device. Enter items manually.':c.signal.aborted?'Canceled. A dispatched request may still count.':'Scan unavailable. Check permission or try manual entry. A retry may count as another scan.')}
  finally{wait(false);controller.current=null}
 }
 function update(i:Row,k:keyof Row,value:string){
  const next={...i,[k]:value}
  if(k==='unit')next.gross=money(cents(next.unit)*Number(next.qty))
  if(k==='qty'){
   if(source||!next.unit)next.unit=money(cents(next.gross)/Number(next.qty))
   else next.gross=money(cents(next.unit)*Number(next.qty))
  }
  if(k==='gross')next.unit=money(cents(next.gross)/Number(next.qty))
  set({...d,items:d.items.map(x=>x===i?next:x)})
 }
 const photoPreview=image&&<div className="photo"><img src={image} alt="Local check preview" style={{width:zoom?'200%':'100%'}} onClick={()=>enlarge(!zoom)}/></div>
 return <div className="check"><section className="panel"><div className="split-heading">
  <h2>Split a check</h2>
  <button className="split-icon" type="button" aria-label="Invite people" title="Invite people"
   aria-expanded={inviting} aria-controls="split-invite" onClick={()=>setInviting(!inviting)}>
   <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/>
   </svg>
  </button>
  <Guide direct/>
 </div>
 <div id="split-invite" hidden={!inviting}>{invitation}</div>
 {notice&&<p role="alert">{notice}</p>}
 {showScanner&&<div className="scan-actions">
 {replacement!==null&&<><p>The current check stays shared while you prepare its replacement.</p>
 <button disabled={working} onClick={discard}>Cancel replacement</button></>}
 <input hidden ref={picker} aria-label="Scan receipt · camera or photo" type="file" accept="image/*" disabled={working||!approved} onChange={async e=>{
  const f=e.target.files?.[0];if(!f)return
  e.target.value='';wait(true);say('')
  try{
   preview(await prepare(f));enlarge(false);trim(false)
  }catch{say('Choose a smaller JPEG or PNG, up to 16 MB.'+(image?' Your previous photo is still selected.':''))}
  finally{wait(false)}
 }}/>
 {!image?<button disabled={working||!approved} onClick={()=>picker.current?.click()}>Take or choose a photo</button>
 :trimming?<><Trim image={image} disabled={working} apply={jpeg=>{preview(jpeg);trim(false);enlarge(false)}}/>
 <button onClick={()=>trim(false)}>Cancel trim</button></>:<>
 <p className="photo-status" role="status">Receipt photo ready</p>
 {photoPreview}
 <div className="photo-tools">
  <button disabled={working} aria-label="Trim photo" onClick={()=>trim(true)}>Trim</button>
  <button disabled={working||!approved} aria-label="Change photo" onClick={()=>picker.current?.click()}>Change</button>
  <button disabled={working} aria-label="Remove photo" onClick={()=>{preview('');enlarge(false);say('')}}>Remove</button>
 </div>
 <p className="scan-note">Remove personal details first. Scanning sends this photo to OpenAI through Forkcast. Forkcast does not store it. OpenAI may retain it in safety logs. Scan approval required.</p>
 <button className="primary" disabled={working||busy||!approved} onClick={recognize}>Send to OpenAI and scan</button>
 </>}
 {working&&<p role="status">Processing… {controller.current&&<button onClick={()=>controller.current?.abort()}>Cancel scan</button>}</p>}
 {!approved&&!trimming&&<p className="scan-note" role="status">{access.status==='checking'?'Checking scan access…':
  access.status==='error'?'Can’t verify scanning. Enter items manually or retry under More options.':
  'Manual entry only. See More options for scan access.'}</p>}
 {!trimming&&<button className={approved?'secondary':'primary'} disabled={working||busy} onClick={()=>{say('');edit(replacement??0)}}>Enter items manually</button>}
 </div>}
 {image&&version!==null&&photoPreview}
 </section>
 {version===null&&replacement===null&&<>
 {receipt&&<><Claims receipt={receipt} actor={actor} people={people} change={change} split={split} busy={busy} offline={offline}/>
 <details className="panel full-check"><summary>View full receipt</summary>
 <Summary b={receipt.bill}/>
 {receipt.owner===actor?<div className="check-tools"><button className="secondary" onClick={()=>{setTip({mode:'amount',input:money(receipt.tip??0)});set(draft(receipt.bill));edit(receipt.version)}}>Correct check</button>
 <button className="secondary" onClick={()=>{setTip(noTip);set(draft());replace(receipt.version)}}>Replace check</button></div>:<p>Only the person who published can correct this check.</p>}
 </details></>}
 {!receipt&&<EvenSplit/>}</>}
 {version!==null&&<form onSubmit={async e=>{
  e.preventDefault()
  if(!canPublish||busy||stale)return
  const replacing=replacement!==null
  const release=!!receipt?.claims?.length
  const warning=replacing?'Replace this check and clear all claims for everyone?':release?
   'Update the shared check? Prices and totals may change. Renamed, removed or repriced items and quantity changes affecting shared units or exceeding available quantities will release those claims.':'Publish reviewed amounts to everyone? Only you can edit this check.'
  if(!confirm(warning))return
  try{
   if(await publish(version,replacing||version===0?combineItems(b):b,tip,replacing,release))discard()
   else say('Claims changed. Refresh the meal and review before publishing again.')
  }catch{say('Could not publish. Refresh meal to check for changes or retry.')}
 }}>
 <fieldset disabled={busy}><section className="panel"><h3>Review items · USD</h3>
 <p>Private until published. Enter prices before discounts. Use separate rows for different prices.</p>
 {source&&<details><summary>Original readings · items and charges</summary>
 <p>Missing quantities start at one. Verify any counts printed in item names.</p>
 {source.items.map((i,n)=><p key={n}>{i.quantity||'?'} × {i.name} · {i.line_price}</p>)}
 {source.charges.map((x,i)=><p key={i}>{x.label} · {x.amount||'—'}</p>)}
 <p>Printed total · {source.total}</p></details>}
 {d.items.map((i,index)=><ItemEditor key={i.id} item={i} index={index} scanned={!!source} update={update}
  remove={()=>set({...d,items:d.items.filter(x=>x!==i)})}/>)}
 <button className="secondary" type="button" disabled={d.items.length>=80} onClick={()=>set({...d,items:[...d.items,row()]})}>Add item</button>
 <hr/>
 {source&&<p>Check the charges against the original readings above. Enter each discount only once.</p>}
 <div className="charge-fields">
 {(Object.keys(fields) as (keyof typeof fields)[]).map(k=>{
 const bad=!Number.isSafeInteger(cents(d[k]))
 return <label key={k}>{fields[k]}<EntryInput zeroDefault={k!=='subtotal'&&k!=='total'} aria-label={fields[k]} aria-invalid={bad} inputMode="decimal" required value={d[k]} onValue={value=>set({...d,[k]:value})}/>
 {bad&&<small>Enter dollars and cents, or 0 if none.</small>}</label>
 })}
 </div>
 {(b.service>0||d.serviceInSubtotal)&&<label className="receipt-option"><input type="checkbox" checked={d.serviceInSubtotal} onChange={e=>set({...d,serviceInSubtotal:e.target.checked})}/><span>Printed subtotal includes the service charge</span></label>}
 <label className="receipt-option"><input type="checkbox" checked={d.taxIncluded} onChange={e=>set({...d,taxIncluded:e.target.checked})}/><span>Tax already in item prices</span></label>
 <p role="status">Calculated subtotal ${money(printedSubtotal)||'—'} · Total ${money(t.total)||'—'}</p>
 {serviceMatches&&<p>The difference matches the service charge. If it appears before the subtotal, check the service charge box above.</p>}
 {d.serviceInSubtotal&&b.service>0&&<p>Shared check shows the item subtotal and service charge separately.</p>}
 {(['subtotal','total'] as const).map(k=>{
  const diff=t[k]-b[k]
  return Number.isFinite(diff)&&diff!==0&&<p key={k}>Calculated {k} is ${money(Math.abs(diff))} {diff>0?'above':'below'} the printed {k}.</p>
 })}
 <TipInput value={tipInput} onChange={setTip} amount={tip} base={base}/>
 {b.gratuity>0&&<p>Gratuity of ${money(b.gratuity)} is already included. Any extra tip is added on top.</p>}
 {b.service>0&&<p>Service is a separate charge. Check whether it covers gratuity.</p>}
 {canPublish&&<p>Group total with tip · ${money(b.total+tip)}</p>}
 {base<0&&<p>Included tax exceeds the item subtotal.</p>}
 {b.subtotal===0&&b.total+tip>0&&<p>Charges need a positive item subtotal. Check discounts or use Split evenly.</p>}
 {source&&<label className="receipt-option confirmation" ><input required type="checkbox"/><span>I verified quantities, charges and discounts</span></label>}
 {d.items.length===0&&<p>Add at least one item.</p>}
 {t.subtotal<0&&<p>The check discount exceeds the item subtotal.</p>}
 {b.taxIncluded&&b.tax>b.total&&<p>Included tax exceeds the printed total.</p>}
 {stale?<p>Check changed. Discard to see the current version.</p>:!valid(b)&&<p>Complete all items and match both amounts to publish.</p>}
 <button className="primary" disabled={stale||!canPublish}>{replacement!==null?'Publish replacement':'Publish check'}</button>
 <button className="secondary" type="button" onClick={()=>{if(confirm('Discard local corrections?'))discard()}}>Discard draft</button></section></fieldset></form>}
 {active&&<details key={receipt?'published':'draft'} className="panel meal-options">
  <summary>More options</summary>
  {showScanner&&<Access actor={actor} {...access}/>}
  {receipt&&<EvenSplit/>}
  {mealControls}
 </details>}
 </div>
}
