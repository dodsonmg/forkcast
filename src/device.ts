// Only the digest is displayed. Never include the credential in a meal snapshot.
const storageKey='forkcast.scan-device.v1'
export function deviceToken(create=true){
 try{
  const cached=localStorage.getItem(storageKey)
  if(cached&&/^[a-f0-9]{64}$/.test(cached))return cached
  if(!create)return null
  const secret=hex(crypto.getRandomValues(new Uint8Array(32)))
  localStorage.setItem(storageKey,secret)
  return secret
 }catch{return null}
}
function hex(bytes:Uint8Array){
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
export async function approvalId(){
 const secret=deviceToken()
 if(!secret)return null
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret))
 return hex(new Uint8Array(bytes))
}
export const endpoint=(import.meta.env.VITE_MEAL_API as string|undefined)||'https://lqjgfnajuihvpnkkviem.supabase.co/functions/v1/meal';
