import {useEffect,useId,useRef,useState} from 'react'
import {branchLabel,branchParts,labelLimit,separator} from './branches'
import {endpoint} from './device'

export type LookupAuth={event:string;participant:string}
type Choice={id:string;text:string;name:string}
const preference='forkcast.manualPlaces'

export function MapLink({id,label}:{id?:string;label:string}){
 if(!id||!label.trim())return null
 const query=new URLSearchParams({api:'1',destination:branchParts(label,true).name,destination_place_id:id})
 return <a className="map-link" target="_blank" rel="noreferrer" href={'https://www.google.com/maps/dir/?'+query}>Directions in Google Maps ↗</a>
}

function address(c:Choice){
 return c.text.startsWith(c.name)?c.text.slice(c.name.length).replace(/^[,\s]+/,''):c.text
}

export function RestaurantLookup({auth,label,id,link,busy,required=false,listed=[]}:{
 auth?:LookupAuth;label:string;id?:string;link:(id:string|undefined,name:string)=>void;busy:boolean
 required?:boolean;listed?:string[]
}){
 const field=useId()
 const {name,branch}=branchParts(label,!!id)
 const room=labelLimit-name.length-separator.length
 const inputRef=useRef<HTMLInputElement>(null)
 const [manual,setManual]=useState(()=>{try{return localStorage.getItem(preference)==='1'}catch{return true}})
 const [typed,setTyped]=useState('')
 const [choices,setChoices]=useState<Choice[]>([])
 const [message,say]=useState('')
 const [selected,setSelected]=useState<Choice>()
 // A saved label, background update or selected prediction must never start a search.
 const input=auth&&!manual&&!id&&typed===label?typed.trim():''
 const event=auth?.event,participant=auth?.participant
 function dismiss(){setTyped('');setChoices([]);say('')}
 function edit(value:string){
  setSelected(undefined)
  if(value.trim()!==input){setChoices([]);say('')}
  setTyped(auth&&!manual?value:'')
  link(undefined,value)
 }
 useEffect(()=>{
  if(!event||!participant||input.length<3)return
  const controller=new AbortController()
  const timer=setTimeout(async()=>{
   say('Searching…')
   try{
    const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({action:'lookup',event_token:event,participant_token:participant,payload:{input}}),
     signal:AbortSignal.any([controller.signal,AbortSignal.timeout(9000)])})
    if(!r.ok)throw Error()
    const {choices}=await r.json()
    if(controller.signal.aborted)return
    setChoices(choices)
    say(choices.length?'':'No matches. Try adding a city or use the name as entered.')
   }catch{
    if(!controller.signal.aborted)say('Search unavailable. You can still enter a restaurant manually.')
   }
  },450)
  return ()=>{clearTimeout(timer);controller.abort()}
 },[input,event,participant])
 useEffect(()=>{if(!label||!event||busy)dismiss()},[label,event,busy])
 return <div className="restaurant-field" onKeyDown={e=>{
  if(e.key==='Escape'){dismiss();inputRef.current?.focus()}
 }}>
  <label className={required?'':'confirm-label'} htmlFor={field}>{required?'Suggest a restaurant':'Confirmed restaurant'}</label>
  <div className="restaurant-input">
   <input ref={inputRef} id={field} required={required} disabled={busy} maxLength={100} autoComplete="off"
    placeholder={auth&&!manual?'Restaurant and city':'Restaurant name'} value={name}
    aria-describedby={auth?field+'-hint':undefined} onChange={e=>edit(e.target.value)}/>
   {label&&<button type="button" aria-label="Clear restaurant" disabled={busy}
    onClick={()=>{edit('');inputRef.current?.focus()}}>×</button>}
  </div>
  {input.length>=3&&<div aria-live="polite">
   {message&&<small>{message}</small>}
   {!!choices.length&&<div className="restaurant-matches">
    {choices.map(c=>{
     const duplicate=listed.includes(c.id)
     return <button type="button" key={c.id} disabled={busy||duplicate}
      onClick={()=>{dismiss();setSelected(c);link(c.id,c.name)}}>
      {c.name}{address(c)&&<small>{address(c)}</small>}{duplicate&&<small>Already suggested</small>}
     </button>
    })}
    <small translate="no">Google Maps</small>
    <button type="button" onClick={dismiss}>Use “{input}” as entered</button>
   </div>}
  </div>}
  {id&&<>
   {selected?.id===id&&address(selected)&&<small>{address(selected)} · Google Maps</small>}
   {room>0&&<label className="branch-field">Location label (optional)
    <input autoComplete="off" placeholder="Neighborhood or street" maxLength={room} value={branch} disabled={busy} autoCapitalize="words"
     onChange={e=>link(id,branchLabel(name,e.target.value))}/>
   </label>}
   <MapLink id={id} label={name}/>
   <button className="textbutton" type="button" disabled={busy} onClick={()=>{link(undefined,label);setSelected(undefined)}}>Remove map link</button>
  </>}
  {auth&&<div className="search-options">
   <label id={field+'-hint'}><input type="checkbox" checked={!manual} onChange={e=>{
    dismiss();setManual(!e.target.checked)
    try{localStorage.setItem(preference,e.target.checked?'0':'1')}catch{/* In-memory preference only. */}
   }}/>Google Maps suggestions</label>
   <details><summary>Privacy</summary>
    <small>With suggestions on, Google receives your search after three characters. Turn suggestions off before entering a private address. The meal saves the name you confirm and the selected place ID. The address and other predictions stay on screen only.
     By using search you agree to the <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noreferrer">Google Maps terms</a>.
     See <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google’s privacy policy</a>.</small>
   </details>
  </div>}
 </div>
}
