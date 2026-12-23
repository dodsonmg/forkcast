import {EntryInput} from './EntryInput'
import {useState} from 'react'
import {allocate,portions,evenly,type Tip} from './allocation'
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
 <label>Check total with tax<EntryInput inputMode="decimal" value={total} onValue={setTotal}/></label>
 <label>Extra tip ($)<EntryInput inputMode="decimal" value={extra} zeroDefault onValue={setExtra}/></label>
 <label>People<EntryInput inputMode="numeric" value={count} onValue={setCount}/></label>
 <div role="status">{parts.length?<><h3>{usd(sum)} total</h3>
 {high===n?<p>{usd(parts[0])} each</p>:<p>{high} × {usd(parts[0])} and {n-high} × {usd(parts[n-1])}</p>}</>:<p>Enter amounts and a headcount from 1 to 999.</p>}</div>
 </details>
}

export function TipInput({value,onChange,amount,base}:{value:Tip,onChange:(v:Tip)=>void,amount:number,base:number}){
 return <div className="tip-entry"><h3>Additional tip</h3>
 <p>For the whole check. Leave at zero if gratuity is covered.</p>
 <div className="tip-modes">{(['amount','percent'] as const).map(mode=><button type="button" key={mode} aria-pressed={value.mode===mode}
  onClick={()=>{if(mode!==value.mode)onChange({mode,input:'0'})}}>{mode==='amount'?'Dollars':'Percent'}</button>)}</div>
 <label>{value.mode==='amount'?'Tip amount ($)':'Tip percentage (%)'}
 <EntryInput inputMode="decimal" value={value.input} zeroDefault onValue={input=>onChange({...value,input})}/></label>
 {value.mode==='percent'&&<small>Based on the discounted pretax subtotal {money(base)&&usd(base)}.</small>}
 <p role="status">{Number.isFinite(amount)?'Extra tip · '+usd(amount):value.mode==='percent'?'Enter 0–100% and check the subtotal.':'Enter a dollar amount or 0.'}</p>
 </div>
}

type Layout=Record<string,number>
type SaveSplits=(version:number,splits:Layout)=>Promise<void>
function price(unit:number,count:number){
 return (unit%count?'≈ ':'')+usd(Math.round(unit/count))
}
function ShareEditor({receipt,split,close,busy}:{receipt:Published,split:SaveSplits,close:()=>void,busy:boolean}){
 const [original]=useState(receipt)
 const [draft,setDraft]=useState<Layout>(original.splits??{})
 const [error,report]=useState('')
 const [saving,setSaving]=useState(false)
 const stale=receipt.version!==original.version
 const claimed=(id:string)=>(receipt.claims??[]).reduce((n,c)=>n+(c.line===id?c.qty:0),0)
 const count=Object.keys(draft).length
 const changed=[...new Set([...Object.keys(draft),...Object.keys(original.splits??{})])]
  .some(key=>draft[key]!==original.splits?.[key])
 async function submit(){
  setSaving(true)
  try{await split(original.version,draft);close()}
  catch(e){report(e instanceof Error?e.message:'Check your connection and retry.');setSaving(false)}
 }
 return <section className="claim-list split-editor" aria-label="Share items">
  <h3>Share items</h3>
  <p>Choose equal shares for each dish. Set to 1 to undo. Everyone claims their own shares after saving.</p>
  {original.bill.items.map(item=>{
   const prefix=item.id+':'
   const keys=Array.from({length:item.qty},(_,i)=>prefix+(i+1))
   const existing=keys.filter(id=>original.splits?.[id]||draft[id])
   const remaining=item.qty-existing.length-claimed(item.id)
   const next=keys.find(id=>!draft[id]&&!original.splits?.[id])
   if(next&&remaining>0)existing.push(next)
   return existing.map(id=>{
    const n=draft[id]??1
    const name=item.name+(item.qty>1?' #'+id.split(':')[1]:'')
    const locked=claimed(id)>0
    function edit(value:number){
     const copy={...draft}
     if(value===1)delete copy[id]
     else copy[id]=value
     setDraft(copy)
    }
    return <div className="claim-line" key={id}>
     <div>{name}<small>{n===1?usd(item.unit)+' whole':price(item.unit,n)+' per share'}{item.discount?' before discount':''}</small>
     {locked&&<small>Release all shares to edit.</small>}</div>
     <button type="button" aria-label={'Fewer shares for '+name} disabled={busy||saving||locked||stale||n===1} onClick={()=>edit(n-1)}>−</button>
     <strong>{n}</strong>
     <button type="button" aria-label={'More shares for '+name} disabled={busy||saving||locked||stale||n===99||(n===1&&count>=80)} onClick={()=>edit(n+1)}>+</button>
    </div>
   })
  })}
  {count>=80&&<p>Up to 80 dishes can be shared.</p>}
  {(stale||error)&&<p role="alert">{stale?'The check changed. Cancel and reopen Share items.':error}</p>}
  <button className="primary" disabled={!changed||busy||saving||stale} onClick={submit}>{saving?'Saving…':'Save splits'}</button>
  <button className="secondary" disabled={saving} onClick={close}>Cancel</button>
 </section>
}

export function Claims({receipt,actor,people,change,split,busy,offline}:{
 receipt:Published,actor:string,people:People,change:Change,split:SaveSplits,busy:boolean,offline:boolean
}){
 const [editing,edit]=useState(false)
 const [done,finish]=useState(false)
 const [notice,say]=useState('')
 const [saving,save]=useState('')
 const {bill,claims=[],tip=0,splits={}}=receipt
 const lines=portions(bill,splits).map(item=>{
  const owners=claims.filter(c=>c.line===item.id)
  const [base,slot]=item.id.split(':')
  const numbered=item.shared&&bill.items.some(x=>x.id===base&&x.qty>1)
  const badge=item.shared?(numbered?'Shared #'+slot:'Shared'):
   Object.keys(splits).some(id=>id.startsWith(base+':'))?'Whole':''
  return {...item,badge,mine:owners.find(c=>c.actor===actor)?.qty??0,left:item.qty-owners.reduce((n,c)=>n+c.qty,0)}
 })
 let result
 try{result=allocate(bill,claims,tip,people.map(p=>p.id),splits)}catch{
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
  const label=(delta>0?'Claim ':'Release ')+i.name+(i.badge?' '+i.badge:'')
  return <button type="button" aria-label={label} disabled={busy||!!saving} onClick={()=>adjust(i.id,i.mine,delta)}>{delta>0?'+':'−'}</button>
 }
 return <section className="panel claiming">
 <div className="my-total" role="status">
 <div><span>Your total</span><strong>{usd(mine.total)}</strong></div>
 <small>{offline?'Offline or out of date · Refresh to verify':saving?'Saving…':result.left?
  result.left+(result.left===1?' item remains':' items remain')+' · Amount may change':'✓ Check reconciled'}</small>
 {notice&&<p role="alert">{notice}</p>}
 </div>
 {editing?<ShareEditor receipt={receipt} busy={busy} split={split} close={()=>edit(false)}/>:<>
 <section className="claim-list yours" aria-labelledby="your-items"><h3 id="your-items">Your items</h3>
 {!groups.length&&<p>You haven’t claimed anything yet.</p>}
 {groups.map(i=><div className="claim-line" key={i.id}>
  <div>{i.name} {i.badge&&<span className={i.shared?'badge shared':'badge'}>{i.badge}</span>}<small>{i.shared?i.mine+' of '+i.qty+' shares':i.mine+' × '+usd(i.unit)}{i.discount?' · discount applied':''}</small></div>
  <b className="portion-cost">{usd(mine.lineCosts.get(i.id)!)}</b>
  {!done&&control(i,-1)}
 </div>)}
 {groups.length>0&&<div className={done?'item-sum':'item-sum editing'}>
  {mine.discount>0&&<div>Check discount <b>−{usd(mine.discount)}</b></div>}
  <div>Subtotal <b>{usd(mine.subtotal)}</b></div>
 </div>}
 </section>
 {!done&&<section className="claim-list available" aria-labelledby="available-items"><h3 id="available-items">Available</h3>
 {available.length===0?<p>All items claimed.</p>:<p>Tap + for each item you’re covering.</p>}
 {available.map(i=><div className="claim-line" key={i.id}>
  <div>{i.name} {i.badge&&<span className={i.shared?'badge shared':'badge'}>{i.badge}</span>}<small>{i.shared?i.left+' of '+i.qty+' available · '+price(i.unit,i.qty)+' per share':i.left+' left · '+usd(i.unit)+' each'}{i.discount?' before discount':''}</small></div>
  {control(i,1)}
 </div>)}
 {available.length>0&&<button className="secondary" disabled={busy||!!saving} onClick={()=>{say('');edit(true)}}>Share items</button>}
 </section>}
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
 </>}
 </section>
}
