import type {Bill} from '../supabase/functions/meal/receipt'
export type Published={version:number,owner:string,bill:Bill}
export const money=(n:number)=>Number.isSafeInteger(n)?(n/100).toFixed(2):''
export function cents(raw:string){
 const fraction=/^\$?\.(\d{1,2})$/.exec(raw.trim())
 if(fraction)return Number(fraction[1].padEnd(2,'0'))
 const match=/^\$?(\d{1,6}|\d{1,3},\d{3})(?:\.(\d{1,2}))?$/.exec(raw.trim())
 return match?Number(match[1].replace(',',''))*100+Number((match[2]||'').padEnd(2,'0')):NaN
}
export const fields={discount:'Check discount',subtotal:'Subtotal after discounts',tax:'Tax',service:'Service charge',gratuity:'Gratuity on check',total:'Printed total'}
export const row=(name='',qty='1',gross='')=>({id:String(crypto.randomUUID()),name,qty,unit:money(cents(gross)/Number(qty)),gross,discount:'0'})
export type Row=ReturnType<typeof row>
export function draft(b?:Bill){
 return {items:b?b.items.map(i=>({...i,qty:String(i.qty),unit:money(i.unit),gross:money(i.gross),discount:money(i.discount)})):[row()],
  serviceInSubtotal:false,taxIncluded:b?.taxIncluded??false,discount:money(b?.discount??0),subtotal:b?money(b.subtotal):'',tax:money(b?.tax??0),service:money(b?.service??0),gratuity:money(b?.gratuity??0),total:b?money(b.total):''}
}
export function bill(d:ReturnType<typeof draft>):Bill{
 const items=d.items.map(i=>({...i,name:i.name.trim(),qty:/^[1-9]\d{0,2}$/.test(i.qty)?Number(i.qty):NaN,unit:cents(i.unit),gross:cents(i.gross),discount:cents(i.discount)}))
 // Shared bills always store the discounted item subtotal and service separately.
 const service=cents(d.service)
 const subtotal=cents(d.subtotal)-(d.serviceInSubtotal?service:0)
 return {items,discount:cents(d.discount),taxIncluded:d.taxIncluded,subtotal,tax:cents(d.tax),service,gratuity:cents(d.gratuity),total:cents(d.total)}
}
export type Scan={items:{name:string,quantity:string,line_price:string}[],charges:{label:string,amount:string}[],total:string}
// Preserve every source row for review. A missing printed quantity is
// provisionally one, never inferred from an item name or silently merged.
export function readScan(s:Scan){
 const d={...draft(),items:s.items.map(i=>row(i.name,i.quantity||'1',i.line_price)),total:s.total}
 const labels:Record<string, keyof typeof fields>={
  subtotal:'subtotal',tax:'tax','sales tax':'tax','service charge':'service',
  gratuity:'gratuity','gratuity included':'gratuity',coupon:'discount',discount:'discount'
 }
 const seen=new Set<string>()
 for(const c of s.charges){
  const label=c.label.trim().toLowerCase()
  if(!Object.hasOwn(labels,label))continue
  const k=labels[label]
  const value=cents(k==='discount'?c.amount.replace(/^-/,''):c.amount)
  d[k]=seen.has(k)?'':money(value)
  seen.add(k)
 }
 return d
}
