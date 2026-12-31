import {useEffect,useState} from 'react'
import {endpoint} from './device'

export type LookupAuth={event:string;participant:string}
type Choice={id:string;text:string}

export function MapLink({id,label}:{id?:string;label:string}){
 if(!id||!label.trim())return null
 const query=new URLSearchParams({api:'1',destination:label,destination_place_id:id})
 return <a target="_blank" rel="noreferrer" href={'https://www.google.com/maps/dir/?'+query}>Directions in Google Maps ↗</a>
}

export function RestaurantLookup({auth,label,id,link,busy}:{
 auth?:LookupAuth;label:string;id?:string;link:(id?:string,query?:string)=>void;busy:boolean
}){
 const [open,setOpen]=useState(false)
 const [query,setQuery]=useState('')
 const [choices,setChoices]=useState<Choice[]>([])
 const [message,say]=useState('')
 const [selected,setSelected]=useState<Choice>()
 const input=query.trim()
 const event=auth?.event,participant=auth?.participant
 useEffect(()=>{
  setChoices([]);say('')
  if(!open||!event||!participant||input.length<3)return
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
    say(choices.length?'Choose a location to link.':'No matches. Try adding a city.')
   }catch{
    if(!controller.signal.aborted)say('Search unavailable. You can still enter a restaurant manually.')
   }
  },450)
  return ()=>{clearTimeout(timer);controller.abort()}
 },[open,input,event,participant])
 return <div className="place-search">
  {id&&<><MapLink id={id} label={label}/>
   {selected?.id===id&&<span>Google Maps · {selected.text}</span>}
   <button type="button" className="secondary" disabled={busy} onClick={()=>{link();setSelected(undefined)}}>Remove map link</button></>}
  {auth&&<><button type="button" className="secondary" disabled={busy} aria-expanded={open}
   onClick={()=>{setOpen(!open);setQuery('')}}>{open?'Cancel search':'Find on Google Maps'}</button>
  {open&&<>
   <label>Search Google Maps
    <input disabled={busy} maxLength={100} value={query} placeholder="Restaurant and city" autoComplete="off"
     onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}} onChange={e=>setQuery(e.target.value)}/>
   </label>
   <small>Google receives this search after 3 characters. Your own restaurant label is shared with the meal.</small>
   <details><summary>Search terms and privacy</summary>
    <small>Use search to find a restaurant. By using it you agree to the <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noreferrer">Google Maps terms</a>.
     Forkcast sends your search through its server to Google and counts each request by time. It stores your label and the selected place ID with the meal. Suggestions stay on screen only.
     See <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google’s privacy policy</a>.</small>
   </details>
   <div role="status">{message}</div>
   {choices.map(c=><button disabled={busy} type="button" className="secondary" key={c.id}
    onClick={()=>{setSelected(c);link(c.id,input);setOpen(false);setQuery('')}}>{c.text}</button>)}
   {!!choices.length&&<small translate="no">Google Maps</small>}
  </>}</>}
 </div>
}
