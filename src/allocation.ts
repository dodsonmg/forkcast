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

export function allocate(b:Bill,claims:Claim[],tip:number,people:string[]){
 const actors=[...new Set(people)].sort()
 actors.push('') // provisional bucket
 const quantities=new Map(b.items.map(i=>[i.id,actors.map(()=>0)]))
 for(const c of claims){
  const q=quantities.get(c.line),index=actors.indexOf(c.actor)
  if(!q||index<0||!c.actor||q[index]||!Number.isInteger(c.qty)||c.qty<1)throw Error('Invalid claim')
  q[index]=c.qty
 }
 const net=actors.map(()=>0)
 let left=0
 for(const item of b.items){
  const q=quantities.get(item.id)!
  const remaining=item.qty-q.reduce((a,b)=>a+b,0)
  if(remaining<0)throw Error('Too many claims')
  q[q.length-1]=remaining
  left+=remaining
  const discounts=distribute(item.discount,q)
  q.forEach((n,i)=>net[i]+=item.unit*n-discounts[i])
 }
 const discounts=distribute(b.discount,net)
 const bases=net.map((n,i)=>n-discounts[i])
 const tax=distribute(b.tax,bases)
 const service=distribute(b.service,bases)
 const gratuity=distribute(b.gratuity,bases)
 const extra=distribute(tip,bases)
 const rows=actors.map((actor,i)=>{
  const subtotal=bases[i],total=subtotal+(b.taxIncluded?0:tax[i])+service[i]+gratuity[i]+extra[i]
  return {actor,subtotal,discount:discounts[i],tax:tax[i],service:service[i],gratuity:gratuity[i],extra:extra[i],total}
 })
 if(rows.reduce((s,r)=>s+r.total,0)!==b.total+tip)throw Error('Check mismatch')
 const pending=rows.pop()!
 return {rows,pending,left,total:b.total+tip}
}
