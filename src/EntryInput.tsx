import {useRef,useState,type InputHTMLAttributes} from 'react'

type Props=Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'> & {
 value:string
 onValue:(value:string)=>void
 zeroDefault?:boolean
}

export function EntryInput({value,onValue,zeroDefault=false,required,inputMode,...props}:Props){
 const [typing,setTyping]=useState(false)
 const firstTap=useRef(false)
 const numeric=inputMode==='numeric'||inputMode==='decimal'
 // Keep a real zero in the draft. Never hide a zero while typing 0.40,
 // or turn an unresolved scan value into a valid amount.
 const muted=zeroDefault&&!typing&&(value==='0'||value==='0.00')
 return <input {...props} inputMode={inputMode} value={muted?'':value}
  placeholder={muted?'0.00':undefined}
  required={required&&!muted}
  onPointerDown={e=>{firstTap.current=document.activeElement!==e.currentTarget}}
  onFocus={e=>{if(numeric)e.currentTarget.select()}}
  onClick={e=>{
   // A browser may place the caret after focus during the first tap.
   if(numeric&&firstTap.current)e.currentTarget.select()
   firstTap.current=false
  }}
  onBlur={()=>{firstTap.current=false;setTyping(false)}}
  onChange={e=>{
   setTyping(e.target.value!=='')
   onValue(zeroDefault&&e.target.value===''?'0.00':e.target.value)
  }}/>
}
