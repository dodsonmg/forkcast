export type Line = {id:string,name:string,qty:number,unit:number,gross:number,discount:number}
export type Bill = {items:Line[],subtotal:number,discount:number,tax:number,service:number,gratuity:number,total:number,taxIncluded:boolean}
export function totals(b:Bill){
 const subtotal=b.items.reduce((n,i)=>n+i.gross-i.discount,0)-b.discount
 return {subtotal,total:subtotal+(b.taxIncluded?0:b.tax)+b.service+b.gratuity}
}
function cents(n:number){return Number.isSafeInteger(n)&&n>=0&&n<=99999999}
function exact(o:object,keys:string){
 return !!o && typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(' ')===keys
}
export function valid(b:Bill){
 if(!exact(b,'discount gratuity items service subtotal tax taxIncluded total')||
    !Array.isArray(b.items)||!b.items.length||b.items.length>80||
    typeof b.taxIncluded!=='boolean'||![b.discount,b.tax,b.service,b.gratuity,b.subtotal,b.total].every(cents))return false
 const ids=new Set<string>()
 for(const i of b.items){
  if(!exact(i,'discount gross id name qty unit')||typeof i.id!=='string'||!/^[a-f0-9-]{36}$/.test(i.id)||ids.has(i.id)||
     typeof i.name!=='string'||!i.name.trim()||i.name.length>80||/[\x00-\x1f]/.test(i.name)||
     !Number.isInteger(i.qty)||i.qty<1||i.qty>999||![i.unit,i.gross,i.discount].every(cents)||
     i.qty*i.unit!==i.gross||i.discount>i.gross)return false
  ids.add(i.id)
 }
 const t=totals(b)
 return b.subtotal===t.subtotal&&b.total===t.total&&(!b.taxIncluded||b.tax<=b.total)
}
