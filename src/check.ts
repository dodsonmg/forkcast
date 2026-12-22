import type {Bill} from '../supabase/functions/meal/receipt'
export type Published={splits?:import("./allocation").Splits,claims?:import('./allocation').Claim[],tip?:number,version:number,owner:string,bill:Bill}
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
// Match a complete tax label only. The printed rate is descriptive.
// Some scans leave the separator or the entire dollar amount in the label.
const taxLine=/^(?:sales\s+)?tax\s*(?:[:@]?\s*(?:\(\s*\d{1,3}(?:\.\d+)?\s*%\s*\)|\d{1,3}(?:\.\d+)?\s*%))?\s*(?:[:–—-]\s*)?(\$[\d,.]+)?$/i
// Preserve every source row for review. A missing printed quantity is
// provisionally one, never inferred from an item name or silently merged.
export function readScan(s:Scan){
 const d={...draft(),items:s.items.map(i=>row(i.name,i.quantity||'1',i.line_price.trim().replace(/^\+\s*/,''))),total:s.total}
 const labels:Record<string, keyof typeof fields>={
  subtotal:'subtotal',tax:'tax','sales tax':'tax','service charge':'service',
  gratuity:'gratuity','gratuity included':'gratuity',coupon:'discount',discount:'discount'
 }
 const seen=new Set<string>()
 for(const c of s.charges){
  const tax=taxLine.exec(c.label.trim())
  const label=tax?'tax':c.label.trim().toLowerCase()
  if(!Object.hasOwn(labels,label))continue
  const k=labels[label]
  const amount=c.amount.trim()||tax?.[1]||''
  const value=cents(k==='discount'?amount.replace(/^-/,''):amount)
  if(tax?.[1]&&cents(tax[1])!==value){
   d.tax=''
   seen.add('tax')
   continue
  }
  d[k]=seen.has(k)?'':money(value)
  seen.add(k)
 }
 return d
}

export function rowErrors(i:Row){
 const errors:Partial<Record<keyof Row,string>>={}
 const unit=cents(i.unit),gross=cents(i.gross),discount=cents(i.discount)
 if(!i.name.trim()||i.name.length>80||/[\x00-\x1f]/.test(i.name))errors.name='Enter a name of 1–80 characters.'
 if(!/^[1-9]\d{0,2}$/.test(i.qty))errors.qty='Enter 1 to 999 whole units.'
 if(!Number.isSafeInteger(gross))errors.gross='Enter the full price before discounts.'
 if(!Number.isSafeInteger(unit))errors.unit=Number.isSafeInteger(gross)&&!errors.qty&&gross%Number(i.qty)
  ?'Price does not divide evenly. Split into separate rows.':'Enter a unit price in dollars.'
 if(!errors.unit&&!errors.gross&&!errors.qty&&unit*Number(i.qty)!==gross)errors.gross='Match quantity × unit price.'
 if(!Number.isSafeInteger(discount)||discount>gross)errors.discount='Use 0 through the line price.'
 return errors
}

// Pool equivalent units only on initial publication or replacement.
// Corrections preserve stable IDs, including independently claimed rows.
export function combineItems(b:Bill):Bill{
 const items:Bill['items']=[]
 for(const item of b.items){
  const match=items.find(i=>i.name.toLowerCase()===item.name.toLowerCase()&&i.unit===item.unit&&
   i.discount*item.qty===item.discount*i.qty&&i.qty+item.qty<=999&&i.gross+item.gross<=99999999)
  if(match){
   match.qty+=item.qty
   match.gross+=item.gross
   match.discount+=item.discount
  }else items.push({...item})
 }
 return {...b,items}
}
