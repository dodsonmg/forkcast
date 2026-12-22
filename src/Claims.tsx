import {useState} from 'react'
import {allocate,evenly,type Tip} from './allocation'
import {money,cents,type Published} from './check'

export type People={id:string,name:string}[]
export type Change=(line:string,previous:number,qty:number)=>Promise<void>
const usd=(n:number)=>'$'+money(n)

export function EvenSplit(){
 const [total,setTotal]=useState(''),[extra,setExtra]=useState('0'),[count,setCount]=useState('2')
 const n=/^[1-9]\d{0,2}$/.test(count)?Number(count):0
 const sum=cents(total)+cents(extra)
 const parts=evenly(sum,n)
 const high=parts.filter(v=>v===parts[0]).length
 return <details className="panel even"><summary>Split evenly</summary>
 <p>Quick calculation for this device. Include any existing gratuity in the check total.</p>
 <label>Check total with tax<input inputMode="decimal" value={total} onChange={e=>setTotal(e.target.value)}/></label>
 <label>Extra tip ($)<input inputMode="decimal" value={extra} onChange={e=>setExtra(e.target.value)}/></label>
 <label>People<input inputMode="numeric" value={count} onChange={e=>setCount(e.target.value)}/></label>
 <div role="status">{parts.length?<><h3>{usd(sum)} total</h3>
 {high===n?<p>{usd(parts[0])} each</p>:<p>{high} × {usd(parts[0])} and {n-high} × {usd(parts[n-1])}</p>}</>:<p>Enter amounts and a headcount from 1 to 999.</p>}</div>
 </details>
}

export function TipInput({value,onChange,amount,base}:{value:Tip,onChange:(v:Tip)=>void,amount:number,base:number}){
 return <div className="tip-entry"><h3>Additional tip</h3>
 <p>For the whole check. Leave at zero if gratuity is covered.</p>
 <div>{(['amount','percent'] as const).map(mode=><button type="button" key={mode} aria-pressed={value.mode===mode}
  onClick={()=>{if(mode!==value.mode)onChange({mode,input:'0'})}}>{mode==='amount'?'Dollars':'Percent'}</button>)}</div>
 <label>{value.mode==='amount'?'Tip amount ($)':'Tip percentage (%)'}
 <input inputMode="decimal" value={value.input} onChange={e=>onChange({...value,input:e.target.value})}/></label>
 {value.mode==='percent'&&<small>Based on the discounted pretax subtotal {money(base)&&usd(base)}.</small>}
 <p role="status">{Number.isFinite(amount)?'Extra tip · '+usd(amount):value.mode==='percent'?'Enter 0–100% and check the subtotal.':'Enter a dollar amount or 0.'}</p>
 </div>
}

export function Claims({receipt,actor,people,change,busy,offline}:{
 receipt:Published,actor:string,people:People,change:Change,busy:boolean,offline:boolean
}){
 const [done,finish]=useState(false)
 const [notice,say]=useState('')
 const [saving,save]=useState('')
 const {bill,claims=[],tip=0}=receipt
 const lines=bill.items.map(item=>{
  const owners=claims.filter(c=>c.line===item.id)
  return {...item,mine:owners.find(c=>c.actor===actor)?.qty??0,left:item.qty-owners.reduce((n,c)=>n+c.qty,0)}
 })
 let result
 try{result=allocate(bill,claims,tip,people.map(p=>p.id))}catch{
  return <section className="panel" role="alert">Cannot allocate this check. Refresh the meal or ask the publisher to check the quantities and discounted subtotal.</section>
 }
 const mine=result.rows.find(x=>x.actor===actor)!
 async function adjust(id:string,qty:number,delta:number){
  if(busy||saving)return
  say('');save(id)
  try{await change(id,qty,qty+delta)}
  catch(e){say(e instanceof Error?e.message:'Refresh the meal and retry.')}
  finally{save('')}
 }
 const groups=lines.filter(i=>i.mine>0)
 const available=lines.filter(i=>i.left>0)
 function control(i:typeof lines[number],delta:number){
  const label=(delta>0?'Claim ':'Release ')+i.name
  return <button type="button" aria-label={label} disabled={busy||!!saving} onClick={()=>adjust(i.id,i.mine,delta)}>{delta>0?'+':'−'}</button>
 }
 return <section className="panel claiming">
 <div className="my-total" role="status">
 <div><span>Your total</span><strong>{usd(mine.total)}</strong></div>
 <small>{offline?'Offline or out of date · Refresh to verify':saving?'Saving…':result.left?
  result.left+(result.left===1?' item remains':' items remain')+' · Amount may change':'✓ Check reconciled'}</small>
 {notice&&<p role="alert">{notice}</p>}
 </div>
 <section className="claim-list yours" aria-labelledby="your-items"><h3 id="your-items">Your items</h3>
 {!groups.length&&<p>You haven’t claimed anything yet.</p>}
 {groups.map(i=><div className="claim-line" key={i.id}>
  <div>{i.name}<small>{i.mine} × {usd(i.unit)}{i.discount?' before discount':''}</small></div>
  {!done&&control(i,-1)}
 </div>)}
 </section>
 {!done&&<section className="claim-list available" aria-labelledby="available-items"><h3 id="available-items">Available</h3>
 {available.length===0?<p>All items claimed.</p>:<p>Tap + for each item you’re covering.</p>}
 {available.map(i=><div className="claim-line" key={i.id}>
  <div>{i.name}<small>{i.left} left · {usd(i.unit)} each{i.discount?' before discount':''}</small></div>
  {control(i,1)}
 </div>)}</section>}
 <details open={done}><summary>Your breakdown</summary>
 <div className="parts">
 <p>Items after discounts <b>{usd(mine.subtotal)}</b></p>
 <p>Tax{bill.taxIncluded?' (included)':''} <b>{usd(mine.tax)}</b></p>
 {bill.service>0&&<p>Service charge <b>{usd(mine.service)}</b></p>}
 {bill.gratuity>0&&<p>Included gratuity <b>{usd(mine.gratuity)}</b></p>}
 <p>Additional tip <b>{usd(mine.extra)}</b></p>
 </div></details>
 <button className="primary" disabled={busy} onClick={()=>finish(!done)}>{done?'Edit my items':'I’m done'}</button>
 <details><summary>Group totals · {usd(result.total)}</summary><div className="parts">
 {people.map(p=><p key={p.id}>{p.name}{actor===p.id?' (you)':''}<b>{usd(result.rows.find(r=>r.actor===p.id)!.total)}</b></p>)}
 {result.left>0&&<p>Unclaimed <b>{usd(result.pending.total)}</b></p>}
 <p className="group-total">Group total <b>{usd(result.total)}</b></p>
 </div>
 {tip>0&&<small className="muted">Printed total {usd(bill.total)} + tip {usd(tip)}</small>}
 </details>
 </section>
}
