import {useRef,useState} from 'react'

const pages=[
 ['Invite your friends','Create a meal, enter your name and tap Share meal on Overview. Friends open the link and join by name. Already have a link? Use Join a meal to paste it here.'],
 ['Pick a day and a place','Suggest dates or restaurants, then start voting for everyone. Vote Yes, Maybe or No on dates. Rank your favorite places first. Anyone can confirm a choice in Results. Already decided? Enter it on Overview.'],
 ['Bring the check','Go straight to Split whenever you like. Enter items manually or scan with an approved device. Check quantities, charges and tip before publishing. To correct or replace your check, open View full receipt.'],
 ['Claim your share','Tap + for each item you’re covering. Sharing a dish? Use Share items, choose equal shares and save. Each person taps + to claim theirs. Tap I’m done for your breakdown or Edit my items to make changes. Totals can change until the check reconciles.']
]

export function Guide(){
 const modal=useRef<HTMLDialogElement>(null)
 const [step,setStep]=useState(0)
 const [title,body]=pages[step]
 return <>
  <button className="help-link" onClick={()=>{setStep(0);modal.current?.showModal()}}>Help</button>
  <dialog ref={modal} className="guide" aria-labelledby="guide-title">
   <div className="guide-head">How Forkcast works
    <button onClick={()=>modal.current?.close()}>Close</button>
   </div>
   <div className="guide-art" aria-hidden="true" style={{backgroundPosition:(step%2*100)+'% '+(step<2?0:100)+'%'}}/>
   <div aria-live="polite" aria-atomic="true">
    <small>Step {step+1} of {pages.length}</small>
    <h2 id="guide-title">{title}</h2>
    <p>{body}</p>
   </div>
   <div className="guide-controls">
    {step>0&&<button onClick={()=>setStep(step-1)}>Back</button>}
    <button className="primary" onClick={()=>step===pages.length-1?modal.current?.close():setStep(step+1)}>{step===pages.length-1?'Done':'Next'}</button>
   </div>
  </dialog>
 </>
}
