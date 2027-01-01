import {useEffect,useId,useRef,useState} from 'react'
import {QRCodeCanvas} from 'qrcode.react'

export function MealQr({title,url,busy}:{title:string;url:string;busy:boolean}){
 const dialog=useRef<HTMLDialogElement>(null)
 const heading=useId()
 const [visible,show]=useState(false)
 useEffect(()=>{
  const modal=dialog.current
  if(!modal||!visible)return
  modal.showModal()
  const hide=()=>modal.close()
  const visibility=()=>{if(document.hidden)hide()}
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',hide)
  return ()=>{
   document.removeEventListener('visibilitychange',visibility)
   window.removeEventListener('pagehide',hide)
  }
 },[visible])
 return <>
  <button type="button" aria-haspopup="dialog" className="secondary meal-qr-button" disabled={busy} onClick={()=>show(true)}>
   <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M1 1h5v5H1zM12 1h5v5h-5zM1 12h5v5H1zM11 10v3h3v4M17 10v3M10 16v2M16 17h2"/>
   </svg>Show QR code
  </button>
  <dialog ref={dialog} className="meal-qr" aria-labelledby={heading} onClose={()=>show(false)}>
   <p className="eyebrow">SCAN TO JOIN</p>
   <h2 id={heading}>{title}</h2>
   {visible&&<QRCodeCanvas value={url} size={320} marginSize={4} level="M" aria-label="Meal invitation QR code"/>}
   <p>Open your phone’s camera and point it at the code. Anyone with the link can join.</p>
   <button className="primary" type="button" onClick={()=>dialog.current?.close()}>Done</button>
  </dialog>
 </>
}
