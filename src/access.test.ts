import {expect,it} from 'vitest'
import {validAccess} from '../supabase/functions/meal/access'
const device_token='0'.repeat(64)
const valid=(command:string,args:object)=>validAccess({command,args,device_token})
it('keeps owner promotion separate from bearer links',()=>{
 expect(valid('invite',{label:'A',kind:'owner'})).toBe(false)
 expect(valid('owner',{label:'A',approval:device_token})).toBe(true)
 expect(valid('redeem',{code:device_token,kind:'owner'})).toBe(false)
 expect(valid('invite',{kind:'guest',label:' '})).toBe(false)
 expect(valid('invite',{kind:'trusted',label:'A'})).toBe(true)
})
it('accepts only explicit controls',()=>{
 expect(valid('pause',{paused:'false'})).toBe(false)
 expect(valid('pause',{paused:false})).toBe(true)
 expect(valid('dashboard',{actor:'you'})).toBe(false)
 expect(valid('limits',{month:100})).toBe(false)
})

import {inviteCode} from './Management'
it('accepts a scan link only from this deployment and keeps meal links separate',()=>{
 const app='https://example.org/forkcast/'
 const fragment='#scan='+device_token
 expect(inviteCode(app+fragment,app)).toBe(device_token)
 for(const url of ['https://user@example.org/forkcast/','https://example.org/other/','https://other.example/forkcast/',app+'?extra=1'])
  expect(inviteCode(url+fragment,app)).toBe('')
 expect(inviteCode(app+'#meal='+device_token,app)).toBe('')
 expect(inviteCode(app+fragment+'&extra',app)).toBe('')
})

it.each(['renameInvite','renameDevice'])('%s only accepts a private label and UUID',command=>{
 const id='12345678-0000-0000-0000-123456789abc'
 expect(valid(command,{id,label:'Phone'})).toBe(true)
 for(const args of [{id,label:' '},{id,label:'a'.repeat(49)},{id,label:'Phone',kind:'owner'},{id:device_token,label:'Phone'}])
  expect(valid(command,args)).toBe(false)
})
