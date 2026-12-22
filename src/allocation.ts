import type {Bill} from '../supabase/functions/meal/receipt'
import {cents} from './check'

export type Claim={line:string,actor:string,qty:number}
export type Tip={mode:'amount'|'percent',input:string}
export const noTip:Tip={mode:'amount',input:'0'}
export function tipCents(tip:Tip,pretax:number){
 const n=cents(tip.input)
 if(tip.mode==='amount')return n
 if(!Number.isSafeInteger(n)||n>10000||!Number.isSafeInteger(pretax)||pretax<0)return NaN
 return Math.round(pretax*n/10000)
}

// Largest remainders, with ties broken by stable participant order.
// Products of two allowed cent values can exceed Number.MAX_SAFE_INTEGER.
export function distribute(amount:number,weights:number[]){
 const sum=weights.reduce((a,b)=>a+b,0)
 if(!Number.isSafeInteger(amount)||amount<0||weights.some(w=>!Number.isSafeInteger(w)||w<0)||(!sum&&amount))
  throw Error('No allocation basis')
 if(!amount)return weights.map(()=>0)
 const products=weights.map(w=>BigInt(amount)*BigInt(w))
 const divisor=BigInt(sum)
 const parts=products.map(x=>Number(x/divisor))
 const order=products.map((x,i)=>({i,r:x%divisor})).sort((a,b)=>Number(b.r-a.r)||a.i-b.i)
 const spare=amount-parts.reduce((a,b)=>a+b,0)
 for(let j=0;j<spare;j++)parts[order[j].i]++
 return parts
}
export function evenly(total:number,count:number){
 if(!Number.isInteger(count)||count<1||count>999||!Number.isSafeInteger(total)||total<0)return []
 return distribute(total,Array(count).fill(1))
}

export type Splits=Record<string,number>
export function portions(b:Bill,splits:Splits){
 return b.items.flatMap(item=>{
  const keys=Object.keys(splits).filter(k=>k.startsWith(item.id+':')).sort()
  const whole=item.qty-keys.length
  if(whole<0)throw Error('Invalid split')
  const discounts=distribute(item.discount,[whole,...keys.map(()=>1)])
  const lines=keys.map((id,j)=>({...item,id,shared:true,qty:splits[id],gross:item.unit,discount:discounts[j+1]}))
  if(whole)lines.unshift({...item,shared:false,qty:whole,gross:whole*item.unit,discount:discounts[0]})
  return lines
 })
}

export function allocate(b:Bill,claims:Claim[],tip:number,people:string[],splits:Splits={}){
 const items=portions(b,splits)
 const actors=[...new Set(people)].sort()
 actors.push('') // provisional bucket
 const quantities=new Map(items.map(i=>[i.id,actors.map(()=>0)]))
 for(const c of claims){
  const q=quantities.get(c.line),index=actors.indexOf(c.actor)
  if(!q||index<0||!c.actor||q[index]||!Number.isInteger(c.qty)||c.qty<1)throw Error('Invalid claim')
  q[index]=c.qty
 }
 const net=actors.map(()=>0)
 const lineCosts=actors.map(()=>new Map<string,number>())
 let left=0
 for(const item of items){
  const q=quantities.get(item.id)!
  const remaining=item.qty-q.reduce((a,b)=>a+b,0)
  if(remaining<0)throw Error('Too many claims')
  q[q.length-1]=remaining
  left+=remaining
  // Use the same cent allocation for the personal list and the check.
  const amounts=item.shared
   ?distribute(item.gross-item.discount,q)
   :distribute(item.discount,q).map((discount,i)=>item.unit*q[i]-discount)
  amounts.forEach((amount,i)=>{
   net[i]+=amount
   if(q[i])lineCosts[i].set(item.id,amount)
  })
 }
 const discounts=distribute(b.discount,net)
 const bases=net.map((n,i)=>n-discounts[i])
 const tax=distribute(b.tax,bases)
 const service=distribute(b.service,bases)
 const gratuity=distribute(b.gratuity,bases)
 const extra=distribute(tip,bases)
 const rows=actors.map((actor,i)=>{
  const subtotal=bases[i],total=subtotal+(b.taxIncluded?0:tax[i])+service[i]+gratuity[i]+extra[i]
  return {actor,lineCosts:lineCosts[i],subtotal,discount:discounts[i],tax:tax[i],service:service[i],gratuity:gratuity[i],extra:extra[i],total}
 })
 if(rows.reduce((s,r)=>s+r.total,0)!==b.total+tip)throw Error('Check mismatch')
 const pending=rows.pop()!
 return {rows,pending,left,total:b.total+tip}
}
