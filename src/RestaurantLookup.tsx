import {useEffect,useRef,useState} from 'react'
import {restaurants,searchURL} from './lookup'

const endpoint=import.meta.env.FORKCAST_PHOTON

export function Attribution(){
 return <small>Address search © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></small>
}

export function Directions({place}:{place:string}){
 if(!place)return null
 return <a className="directions" target="_blank" rel="noopener noreferrer"
  href={'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(place)}>Directions in Google Maps ↗</a>
}

export function RestaurantLookup({value,onPick,busy}:{value:string,onPick:(value:string)=>void,busy:boolean}){
 const [results,setResults]=useState<string[]>([])
 const [status,setStatus]=useState('')
 const [loading,setLoading]=useState(false)
 const pending=useRef<AbortController|null>(null)
 const [cooldown,setCooldown]=useState(false)
 useEffect(()=>{
  if(!cooldown)return
  const timer=setTimeout(()=>setCooldown(false),1000)
  return ()=>clearTimeout(timer)
 },[cooldown])
 useEffect(()=>{
  setResults([])
  setStatus('')
  setLoading(false)
  return ()=>{pending.current?.abort();pending.current=null}
 },[value])
 if(!endpoint)return null
 async function search(){
  if(pending.current||cooldown)return
  setCooldown(true)
  const request=new AbortController()
  pending.current=request
  const timer=setTimeout(()=>request.abort(),6000)
  setLoading(true)
  setResults([])
  setStatus('Searching…')
  try{
   const response=await fetch(searchURL(endpoint,value),{signal:request.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'})
   if(!response.ok)throw Error()
   const choices=restaurants(await response.json())
   if(pending.current!==request)return
   setResults(choices)
   setStatus(choices.length?'Choose a location, then review before saving.':'No street addresses found. Try adding a city or enter details manually.')
  }catch{
   if(pending.current===request)setStatus('Search unavailable. You can still enter details manually.')
  }finally{
   clearTimeout(timer)
   if(pending.current===request){pending.current=null;setLoading(false)}
  }
 }
 return <div className="lookup">
  <small>Include a city. Search sends the restaurant field to {new URL(endpoint).host}.</small>
  <button className="secondary" type="button" disabled={busy||loading||cooldown||value.trim().length<3} onClick={search}>Search restaurants</button>
  <small role="status">{status}</small>
  {results.map(place=><button key={place} type="button" disabled={busy||place.length>100}
   onClick={()=>{setResults([]);setStatus('');onPick(place)}}>{place}{place.length>100&&' (over 100 characters, enter a shorter address manually)'}</button>)}
  {!!results.length&&<small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></small>}
 </div>
}
