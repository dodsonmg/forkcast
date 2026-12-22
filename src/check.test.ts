import {it,expect} from 'vitest'
import {rowErrors,cents,bill,draft,readScan} from './check'
import {valid,totals} from '../supabase/functions/meal/receipt'
import {cleanPhoto,photo,recognize} from '../supabase/functions/meal/scan'
const s={items:[{name:'Tea',quantity:'2',line_price:'6.00'}],charges:[],total:'7.00'}
it('uses exact cents and rejects ambiguous inputs',()=>{
 expect(cents('$1,008.09')).toBe(100809)
 for(const x of ['.4','.40','0.4','0.40',' $.4 '])expect(cents(x)).toBe(40)
 expect(cents('.04')).toBe(4)
 expect(cents('.0')).toBe(0)
 for(const x of ['','.','$.','.400','..4','1e2','0.111','-1','1,2','0x10'])expect(cents(x)).toBeNaN()
})
it('preserves separate rows, signed discounts, tax treatment and line IDs',()=>{
 const d=readScan(s)
 d.items[0].discount='1'
 const b=bill({...d,discount:'1',subtotal:'4',tax:'1',gratuity:'1',service:'1'})
 expect(valid(b)).toBe(true)
 expect(bill(draft(b))).toEqual(b)
 expect(totals({...b,taxIncluded:true}).total).toBe(600)
 expect(valid({...b,items:[...b.items,...b.items],subtotal:900,total:1200})).toBe(false)
 expect(valid({...b,items:[{...b.items[0],unit:1}]})).toBe(false)
 expect(valid({...b,total:600})).toBe(false)
 expect(valid({...b,...{photo:'private'}})).toBe(false)
})
it('drops raw provider text and rejects invalid extraction without live requests',async()=>{
 expect(photo('data:image/jpeg;base64,AAAA')).toBe(false)
 const fake=(v:unknown)=>async()=>Response.json({usage:{input_tokens:500,output_tokens:100},output:[{content:[{text:JSON.stringify(v)}]}]})
 expect(await recognize('sample','',fake({...s,text:'private'}))).toEqual({...s,cost:360})
 await expect(recognize('sample','',fake({...s,text:'',items:[{}]}))).rejects.toThrow()
})
it('keeps printed amounts for review and flags multiple tax readings',()=>{
 const scan={items:[{name:'2 BURGERS',quantity:'',line_price:'30.00'}],total:'26.00',charges:[
  {label:'Coupon',amount:'-6.00'},{label:'SUBTOTAL',amount:'24.00'},{label:'Tax',amount:'2.00'}]}
 const d=readScan(scan)
 expect(valid(bill(d))).toBe(true)
 expect(d.items[0]).toMatchObject({name:'2 BURGERS',qty:'1',gross:'30.00'})
 expect(readScan({...scan,charges:[...scan.charges,{label:'Tax',amount:'1'}]}).tax).toBe('')
})
it('removes phone metadata and padding without dropping progressive scans',()=>{
 // Four-pixel-wide synthetic white JPEG with multiple scans.
 const raw=atob('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/wgALCAAEAAQBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACP/aAAgBAQAAAAFU/wD/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAn//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAY/An//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/IX//2gAIAQEAAAAQ/wD/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/EH//2Q==')
 const prefix='data:image/jpeg;base64,'
 const encode=(b:string)=>prefix+btoa(b)
 const withExif=raw.slice(0,2)+'\xff\xff\xe1\x00\x0eExif\x00\x00secret'+raw.slice(2)
 const cleaned=cleanPhoto(encode(withExif))
 expect(cleaned).toBeTruthy()
 expect(cleaned).toBe(cleanPhoto(encode(raw)))
 const data=atob(cleaned!.slice(prefix.length))
 expect(data).not.toContain('secret')
 expect(data.split('\xff\xda').length).toBeGreaterThan(2)
 const pos=raw.indexOf('\xff\xc2')+5
 expect(photo(encode(raw.slice(0,pos)+'\x08\x01'+raw.slice(pos+2)))).toBe(false)
 expect(photo(encode(raw.slice(0,-1)))).toBe(false)
 expect(photo(encode(raw+'trailing'))).toBe(false)
 expect(photo(encode(raw.slice(0,2)+'\xff\xe1\xff\xff'+raw.slice(2)))).toBe(false)
})

import {rpcResult} from '../supabase/functions/meal/rpc'
it('returns a recognized check after PostgREST acknowledges settlement without JSON',async()=>{
 const send=async()=>Response.json({usage:{input_tokens:500,output_tokens:100},output:[{content:[{text:JSON.stringify({...s,text:'private'})}]}]})
 const {cost,...result}=await recognize('sample','',send)
 expect(cost).toBe(360)
 await rpcResult('settle_scan',new Response(null,{status:204}))
 expect(result).toEqual(s)
 await expect(rpcResult('settle_scan',new Response(null,{status:500}))).rejects.toThrow()
 await expect(rpcResult('reserve_scan',new Response(null,{status:204}))).rejects.toThrow()
 expect(await rpcResult('reserve_scan',Response.json(false))).toBe(false)
})

it('reconciles service before or after subtotal without counting it twice',()=>{
 const d=readScan({...s,charges:[{label:'Service charge',amount:'1.00'},{label:'Subtotal',amount:'7.00'}]})
 expect(valid(bill(d))).toBe(false)
 const b=bill({...d,serviceInSubtotal:true})
 expect(valid(b)).toBe(true)
 expect(b).toEqual(bill({...d,subtotal:'6'}))
 expect(bill(draft(b))).toEqual(b)
 expect(valid(bill({...d,serviceInSubtotal:true,total:'8'}))).toBe(false)
 expect(valid(bill({...d,serviceInSubtotal:true,subtotal:'6.99'}))).toBe(false)
 expect(valid(bill({...d,serviceInSubtotal:true,discount:'1',subtotal:'6',tax:'.50',gratuity:'1',total:'7.50'}))).toBe(true)
})

it('uses the printed tax amount even when the label contains a rate',()=>{
 const scan={items:[{name:'Dinner',quantity:'1',line_price:'103.33'}],total:'109.53'}
 for(const [label,amount] of [['TAX 6%','$6.20'],['TAX 6% -','6.20'],['TAX 6% - $6.20',''],['Sales tax (6.00%)','6.20'],['Tax @ 6 %','6.20']]){
  const d=readScan({...scan,charges:[{label:'Subtotal',amount:'103.33'},{label,amount}]})
  expect(d.tax).toBe('6.20')
  expect(valid(bill(d))).toBe(true)
 }
})
it('leaves conflicting or missing tax amounts for review and skips unrelated labels',()=>{
 for(const [label,amount] of [['TAX 6%',''],['TAX 6%','-6.20'],['Tax 6% - $6.20','6.21']]){
  expect(readScan({...s,charges:[{label,amount}]}).tax).toBe('')
 }
 for(const label of ['Taxable sales','Pre-tax subtotal','Tax exemption','Tax included']){
  expect(readScan({...s,charges:[{label,amount:'6.20'}]}).tax).toBe('0.00')
 }
 expect(readScan({...s,charges:[{label:'Tax',amount:'1'},{label:'Sales tax 6%',amount:'2'}]}).tax).toBe('')
})

it('retains an explicitly priced upgrade and flags a missing price for review',()=>{
 const d=readScan({...s,items:[...s.items,{name:'Large',quantity:'',line_price:'+$0.40'},{name:'Extra ice',quantity:'',line_price:''}]})
 expect(d.items[1].unit).toBe('0.40')
 expect(rowErrors(d.items[1])).toEqual({})
 expect(rowErrors(d.items[2])).toHaveProperty('gross')
 expect(valid(bill(d))).toBe(false)
 expect(rowErrors({...d.items[1],discount:'.45'})).toHaveProperty('discount')
 expect(rowErrors({...d.items[1],qty:'3',unit:''}).unit).toContain('divide evenly')
})

it('combines identical prices and discount rates only on fresh publication',async()=>{
 const {combineItems}=await import('./check')
 const b=bill(readScan({...s,items:['3','3','4','3'].map(line_price=>({name:'Tea',quantity:'1',line_price}))}))
 b.items[3].discount=10
 const result=combineItems(b)
 expect(result.items.map(i=>i.qty)).toEqual([2,1,1])
 expect(result.items[0].gross).toBe(600)
 expect(b.items[0].qty).toBe(1)
})
it('separates half-glass sizes only with an unambiguous printed count',async()=>{
 const scan=async(text:string)=>{
  const items=[{name:'GL-WHITE',quantity:'1/2',line_price:'8.50'}]
  const send=async()=>Response.json({usage:{input_tokens:500,output_tokens:100},output:[{content:[{text:JSON.stringify({...s,items,text})}]}]})
  return readScan(await recognize('sample','',send)).items[0]
 }
 const line='2  1/2 GL-WHITE   8.50'
 expect(await scan(line)).toMatchObject({qty:'2',name:'1/2 GL-WHITE',unit:'4.25',gross:'8.50'})
 expect(await scan('1 1/2 GL-WHITE 8.50')).toMatchObject({qty:'1',unit:'8.50'})
 for(const text of ['1/2 GL-WHITE 8.50','1 1/2 GL-WHITE 4.25',line+'\n1 1/2 GL-WHITE 8.50']){
  expect(rowErrors(await scan(text)).qty).toBeTruthy()
 }
})
