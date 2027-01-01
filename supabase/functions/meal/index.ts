import {lookup} from './lookup.ts';
import {validAccess} from './access.ts';
import {rpcResult} from './rpc.ts';
import {cleanPhoto,recognize} from './scan.ts';
import {valid} from './receipt.ts';
import {functionOrigin} from './site.mjs';
const url=Deno.env.get('SUPABASE_URL')!;
const origin=functionOrigin(url,Deno.env.get('FORKCAST_SITE'));
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type, apikey, authorization','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
const respond=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
async function rpc(name:string,body:unknown){
 const r=await fetch(url+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body)});
 return rpcResult(name,r);
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return respond({error:'method_not_allowed'},405);
 if(req.headers.get('origin')&&req.headers.get('origin')!==origin)return respond({error:'origin_not_allowed'},403);
 try{
  if(!req.body)return respond({error:'invalid_request'},400);
  const scanning=new URL(req.url).pathname.endsWith('/scan');
  const reader=req.body.getReader();let size=0;const chunks:Uint8Array[]=[];
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>(scanning?2010000:49152)){await reader.cancel();return respond({error:'request_too_large'},413)}chunks.push(value)}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
  let b;try{b=JSON.parse(new TextDecoder().decode(bytes))}catch{return respond({error:'invalid_request'},400)}
  if(new URL(req.url).pathname.endsWith('/access')){
   if(size>1024||!validAccess(b))return respond({error:'invalid_request'},400);
   if(!await rpc('forkcast_limit',{category:'other'}))return respond({error:'rate_limited'},429);
   const toggle=b.command==='pausePlaces';
   const data=await rpc('scan_access',toggle?{...b,command:'dashboard',args:{}}:b);
   if(!data)return respond({error:'unavailable'},403);
   if(b.command!=='redeem')data.enabled=!!Deno.env.get('FORKCAST_VISION_KEY')&&Deno.env.get('FORKCAST_SCANS')==='approved-4.1-mini-040-160';
   if(b.command!=='redeem'){
    const info=await rpc('lookup_control',{device_token:b.device_token,pause_value:toggle?b.args.paused:null});
    if(!info)return respond({error:'unavailable'},403);
    data.lookup={...info,configured:!!Deno.env.get('FORKCAST_PLACES_KEY')};
   }
   return respond(data);
  }
  if(!b||!['rsvp','lookup','splitItems','claim','scan','publishReceipt','stage','create','join','get','update','close','propose','vote','suggest','removePlace','rank'].includes(b.action)||typeof b.event_token!=='string'||typeof b.participant_token!=='string'||!/^[a-f0-9]{64}$/.test(b.event_token)||!/^[a-f0-9]{64}$/.test(b.participant_token))return respond({error:'invalid_request'},400);
  const payload=b.payload??{};if(typeof payload!=='object'||Array.isArray(payload))return respond({error:'invalid_request'},400);
  if(scanning!==(b.action==='scan'))return respond({error:'invalid_request'},400);
  if(b.action==='lookup'){
   const input=payload.input;
   if(typeof input!=='string'||input.trim().length<3||input.length>100)return respond({error:'invalid_request'},400);
   const secret=Deno.env.get('FORKCAST_PLACES_KEY');
   if(!secret)return respond({error:'disabled'},403);
   if(!await rpc('forkcast_limit',{category:'other'}))return respond({error:'rate_limited'},429);
   const meal=await rpc('forkcast_event',{action:'get',event_token:b.event_token,participant_token:b.participant_token,payload:{}});
   if(!meal?.you)return respond({error:'unavailable'},403);
   const choices=await lookup(input.trim(),secret,()=>rpc('reserve_lookup',{}));
   return choices?respond({choices}):respond({error:'unavailable'},429);
  }
  if(scanning){
   const secret=Deno.env.get('FORKCAST_VISION_KEY');
   if(!secret||Deno.env.get('FORKCAST_SCANS')!=='approved-4.1-mini-040-160')return respond({error:'disabled'},403);
   if(!await rpc('forkcast_limit',{category:'other'}))return respond({error:'rate_limited'},429);
   const meal=await rpc('forkcast_event',{action:'get',event_token:b.event_token,participant_token:b.participant_token,payload:{}});
   if(!meal.you||(meal.receipt&&meal.receipt.owner!==meal.you))return respond({error:'unavailable'},403);
   const device_token=b.device_token??null;
   if(device_token!==null&&(typeof device_token!=='string'||!/^[a-f0-9]{64}$/.test(device_token)))return respond({error:'invalid_request'},400);
   const authorize=(scan_id:string|null)=>rpc('authorize_scan',{actor_id:meal.you,device_token,scan_id});
   if(Object.keys(payload).length===0){
    return await authorize(null)?respond({allowed:true}):respond({error:'unavailable'},403);
   }
   const image=cleanPhoto(payload.image);
   if(typeof payload.id!=='string'||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(payload.id)||!image)return respond({error:'invalid_request'},400);
   if(!await authorize(payload.id))return respond({error:'unavailable'},403);
   const {cost,...result}=await recognize(image,secret);
   await rpc('settle_scan',{scan_id:payload.id,cost_micros:cost});
   return respond(result);
  }
  if(size>8192&&b.action!=='publishReceipt')return respond({error:'request_too_large'},413);
  if(b.action==='splitItems'&&(Object.keys(payload).length!==2||!Number.isSafeInteger(payload.version)||payload.version<1||
   !payload.splits||typeof payload.splits!=='object'||Array.isArray(payload.splits)||Object.keys(payload.splits).length>80||
   Object.entries(payload.splits).some(([k,v])=>!/^[a-f0-9-]{36}:[1-9]\d{0,2}$/.test(k)||typeof v!=='number'||!Number.isInteger(v)||v<2||v>99)))
   return respond({error:'invalid_request'},400);
  if(b.action==='claim'&&(Object.keys(payload).length!==4||typeof payload.line!=='string'||!/^[a-f0-9-]{36}(?::[1-9]\d{0,2})?$/.test(payload.line)||
   !Number.isSafeInteger(payload.version)||payload.version<1||
   ![payload.qty,payload.previous].every(n=>Number.isInteger(n)&&n>=0&&n<=999)))return respond({error:'invalid_request'},400);
  if(b.action==='publishReceipt'&&(Object.keys(payload).some(k=>!['bill','version','tip','release','replace'].includes(k))||
   !Number.isSafeInteger(payload.version)||!valid(payload.bill)||
   ('tip' in payload&&(!Number.isInteger(payload.tip)||payload.tip<0||payload.tip>99999999))||
   ('release' in payload&&typeof payload.release!=='boolean')||('replace' in payload&&typeof payload.replace!=='boolean')))
   return respond({error:'invalid_receipt'},400);
  if(b.action==='stage'&&(Object.keys(payload).length!==3||!['dates','places'].includes(payload.tool)||
    typeof payload.voting!=='boolean'||!Number.isSafeInteger(payload.version)))return respond({error:'invalid_request'},400);
  if(['suggest','removePlace','rank'].includes(b.action)){
   const id=(value:unknown)=>typeof value==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
   if(Object.keys(payload).length!==(b.action==='suggest'&&'googleId' in payload?2:1)||
     (b.action==='suggest'&&(typeof payload.name!=='string'||!payload.name.trim()||payload.name.length>100||payload.name.includes('\0')))||
     (b.action==='removePlace'&&!id(payload.id))||
     (b.action==='rank'&&(!Array.isArray(payload.ids)||payload.ids.length>30||!payload.ids.every(id)||new Set(payload.ids).size!==payload.ids.length))
   )return respond({error:'invalid_request'},400);
  }
  if(b.action==='create'||b.action==='join'){if(typeof payload.display_name!=='string'||!payload.display_name.trim()||payload.display_name.length>60)return respond({error:'invalid_name'},400)}
  if(b.action==='create'||b.action==='update'){if(typeof payload.name!=='string'||!payload.name.trim()||payload.name.length>80)return respond({error:'invalid_name'},400)}
  if(b.action==='rsvp'&&(Object.keys(payload).length!==1||!Number.isInteger(payload.size)||payload.size<0||payload.size>99))
   return respond({error:'invalid_request'},400);
  if(b.action==='propose'||b.action==='vote'){
   const voting=b.action==='vote';
   if(Object.keys(payload).length!==(voting?2:1)||typeof payload.date!=='string'||
      !/^\d{4}-\d{2}-\d{2}$/.test(payload.date)||
      (voting&&!['Yes','Maybe','No'].includes(payload.choice)))return respond({error:'invalid_request'},400);
   const day=new Date(payload.date+'T00:00:00Z');
   if(!Number.isFinite(+day)||day.toISOString().slice(0,10)!==payload.date)return respond({error:'invalid_details'},400);
  }
  if(b.action==='update'){if(typeof payload.place!=='string'||payload.place.length>100||!Number.isInteger(payload.version)||typeof payload.date!=='string'||(payload.date!==''&&!/^\d{4}-\d{2}-\d{2}$/.test(payload.date)))return respond({error:'invalid_details'},400);
  if(payload.date){const d=new Date(payload.date+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==payload.date)return respond({error:'invalid_details'},400)}}
  const allowed=await rpc('forkcast_limit',{category:['create','join'].includes(b.action)?b.action:'other'});if(!allowed)return respond({error:'rate_limited'},429);
  const result=await rpc('meal_with_attendance',{action:b.action,event_token:b.event_token,participant_token:b.participant_token,payload});
  if(!Deno.env.get('FORKCAST_PLACES_KEY')&&result.lookupEnabled)result.lookupEnabled=false;
  const code=result.error==='not_found'?404:result.error==='unauthorized'?403:['stage_changed','conflict','claimed','confirm_release'].includes(result.error)?409:result.error?400:200;
  return respond(result,code);
 }catch{return respond({error:'server_error'},500)}
});
