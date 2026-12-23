import {it,expect} from 'vitest'
import {allocate,distribute,tipCents} from './allocation'
const item={id:'x',name:'Pizza',qty:3,unit:1200,gross:3600,discount:0}
const bill={items:[item],discount:0,subtotal:3600,tax:0,taxIncluded:false,service:0,gratuity:0,total:3600}
const a={line:'x',actor:'a',qty:2},b={line:'x',actor:'b',qty:1}
it('keeps unclaimed charges provisional and allows households',()=>{
 const charged={...bill,tax:300,service:120,gratuity:600,total:4620}
 const {left,rows,pending}=allocate(charged,[a],0,['b','a'])
 expect(left).toBe(1)
 expect(rows[0].total).toBe(3080)
 expect(pending.total).toBe(1540)
 expect(allocate(bill,[a,b],0,['b','a','c']).rows.map(x=>x.total)).toEqual([2400,1200,0])
})
it('discounts items before applying check discounts, then shares taxes and tip',()=>{
 const check={...bill,items:[{...item,qty:1,unit:2300,gross:2300,discount:300},{...item,id:'y',qty:1,unit:1000,gross:1000}],discount:300,subtotal:2700,tax:270,total:2970}
 const {rows}=allocate(check,[{...a,qty:1},{...b,line:'y'}],540,['a','b'])
 expect(rows.map(r=>r.total)).toEqual([2340,1170])
 expect(rows.map(r=>r.extra)).toEqual([360,180])
})
it('uses a fixed amount or a percentage of discounted pretax cents',()=>{
 expect(tipCents({mode:'percent',input:'20'},5000)).toBe(1000)
 expect(tipCents({mode:'amount',input:'10'},5000)).toBe(1000)
 expect(tipCents({mode:'percent',input:'12.5'},1004)).toBe(126)
 expect(tipCents({mode:'percent',input:'101'},100)).toBeNaN()
})
it('handles included taxes and deterministic odd cents',()=>{
 const check={...bill,taxIncluded:true,tax:300,gratuity:400,total:4000}
 const {rows}=allocate(check,[b,a],0,['b','a'])
 expect(rows.map(r=>r.total)).toEqual([2667,1333])
 expect(distribute(10000,[1,1,1])).toEqual([3334,3333,3333])
 expect(()=>distribute(100,[])).toThrow('No allocation basis')
 expect(distribute(99999999,[99999998,1])).toEqual([99999998,1])
})
it('rejects stale, duplicate and excessive claims and undefined proportional charges',()=>{
 for(const invalid of [[a,a],[a,{...b,qty:2}],[{...a,line:'z'}],[{...a,actor:'c'}]])expect(()=>allocate(bill,invalid,0,['a','b'])).toThrow()
 expect(()=>allocate({...bill,discount:3600,subtotal:0,total:0},[a,b],100,['a','b'])).toThrow()
})
it('reconciles every cent over a range of quantities and discounts',()=>{
 for(let count=1;count<40;count++){
  const amounts=distribute(3179,Array.from({length:count},(_,i)=>i+1))
  expect(amounts.reduce((a,b)=>a+b)).toBe(3179)
 }
})
it('shares individual units with deterministic spare cents and no implicit claimant',()=>{
 const check={...bill,items:[{...item,unit:1000,gross:3000}],subtotal:3000,total:3000}
 const splits={'x:1':3,'x:2':2}
 const actors=['c','a','b']
 const allocateShares=(claims:typeof a[])=>allocate(check,claims,0,actors,splits)
 expect(allocateShares([]).pending.total).toBe(3000)
 const third=actors.map(actor=>({actor,line:'x:1',qty:1}))
 expect(allocateShares(third).rows.map(r=>r.total)).toEqual([334,333,333])
 const full=[...third,{...a,line:'x:2'},b]
 expect(allocateShares(full).rows.map(r=>r.total)).toEqual([1334,1333,333])
 expect(allocateShares(full).left).toBe(0)
 expect(()=>allocateShares([a])).toThrow()
 expect(()=>allocateShares([{...a,line:'x:2',qty:3}])).toThrow()
 const discounted={...check,items:[{...check.items[0],discount:300}],subtotal:2700,tax:270,total:2970}
 expect(allocate(discounted,full,540,actors,splits).rows.map(r=>r.total)).toEqual([1560,1560,390])
})

it('shows exact line costs before the personal check discount, including spare cents',()=>{
 const check={...bill,items:[{...item,unit:1000,gross:3000,discount:1}],subtotal:2699,discount:300,total:2699}
 const actors=['a','b','c']
 const claims=[...actors.map(actor=>({line:'x:1',actor,qty:1})),a]
 const result=allocate(check,claims,0,actors,{'x:1':3})
 expect(result.rows.map(r=>r.lineCosts.get('x:1'))).toEqual([334,333,333])
 expect(result.rows[0].lineCosts.get('x')).toBe(1999)
 for(const r of result.rows){
  expect([...r.lineCosts.values()].reduce((sum,n)=>sum+n,0)-r.discount).toBe(r.subtotal)
 }
})
