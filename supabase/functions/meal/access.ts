const hex=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
export function validAccess(b:any){
 if(!b||!hex(b.device_token)||typeof b.command!=='string'||Object.keys(b).length!==3)return false
 const a=b.args
 if(!a||Array.isArray(a)||typeof a!=='object')return false
 const size=Object.keys(a).length
 const id=typeof a.id==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(a.id)
 const label=typeof a.label==='string'&&a.label.trim().length>0&&a.label.length<=48&&!/[\u0000-\u001f]/.test(a.label)
 switch(b.command){
  case 'dashboard':return size===0
  case 'pausePlaces':case 'pause':return size===1&&typeof a.paused==='boolean'
  case 'invite':return size===2&&label&&['trusted','guest'].includes(a.kind)
  case 'owner':return size===2&&label&&hex(a.approval)
  case 'redeem':return size===1&&hex(a.code)
  case 'renameInvite':case 'renameDevice':return size===2&&id&&label
  case 'cancel':case 'revoke':return size===1&&id
  default:return false
 }
}
