import {useRef,useState} from 'react'

const pages=[
 ['Invite your friends',<>
  Tap <kbd>Create meal</kbd> and enter your name. On <kbd>Overview</kbd> or <kbd>Split</kbd>, tap <kbd>Share meal</kbd> or <kbd>Copy link</kbd>.
  Friends can open the link or paste it into <kbd>Join a meal</kbd>.
 </>],
 ['Pick a day and a place',<>
  Add suggestions in <kbd>Dates</kbd> or <kbd>Places</kbd>, then tap <kbd>Start voting</kbd> for everyone.
  Vote <kbd>Yes</kbd>, <kbd>Maybe</kbd> or <kbd>No</kbd> on dates. Put your favorite restaurant first.
  Anyone can confirm a choice in <kbd>Results</kbd>. Already decided? Enter it on <kbd>Overview</kbd>.
 </>],
 ['Bring the check',<>
  Go straight to <kbd>Split</kbd> anytime. Choose <kbd>Enter items manually</kbd> or scan with an approved device.
  Check quantities, charges and tip before you tap <kbd>Publish check</kbd>.
  To correct or replace your check, open <kbd>View full receipt</kbd>.
 </>],
 ['Claim your share',<>
  Tap <kbd>+</kbd> for each item you’re covering. Sharing a dish? Tap <kbd>Share items</kbd>, choose equal shares and tap <kbd>Save splits</kbd>.
  Each person taps <kbd>+</kbd> to claim theirs. Tap <kbd>I’m done</kbd> for your breakdown or <kbd>Edit my items</kbd> to make changes.
  Totals can change until the check reconciles.
 </>]
] as const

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
