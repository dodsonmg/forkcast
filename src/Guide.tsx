import {useId,useRef,useState} from 'react'

const pages=[
 ['Browser or Home Screen?',<>
  You can use Forkcast right here. Want an icon? In Safari on iPhone, tap <kbd>Share</kbd>. In Chrome on Android, open <kbd>⋮</kbd>. Choose <kbd>Add to Home Screen</kbd>.
  <br/><br/>Open the icon before joining a meal or enabling scans. Your browser and Home Screen may remember different meals and permissions.
 </>,'browser'],
 ['Invite your friends',<>
  Tap <kbd>Create meal</kbd> and enter your name. On <kbd>Overview</kbd> or via the share icon on <kbd>Split</kbd>, choose <kbd>Show QR code</kbd> for friends at the table. Otherwise use <kbd>Share meal</kbd> or <kbd>Copy link</kbd>.
  Friends can open the link or paste it into <kbd>Join a meal</kbd>.
 </>],
 ['Pick a day and a place',<>
  Add suggestions in <kbd>Dates</kbd> or <kbd>Places</kbd>, then tap <kbd>Start voting</kbd> for everyone.
  <br/><br/>For directions, type a restaurant and city and choose a Google suggestion. Places blocks repeats of the same Google location. Use <kbd>Location label</kbd> to distinguish branches, like “Fairfax” and “Arlington”.
  For manual entry, turn off <kbd>Google Maps suggestions</kbd> before typing if the option appears.
  <br/><br/>Vote <kbd>Yes</kbd>, <kbd>Maybe</kbd> or <kbd>No</kbd> on dates. Put your favorite restaurant first.
  Anyone can confirm a choice in <kbd>Results</kbd>. Already decided? Open Edit meal details on <kbd>Overview</kbd>.
 </>],
 ['Bring the check',<>
  Go straight to <kbd>Split</kbd> anytime. Choose <kbd>Enter items manually</kbd> or scan with an approved device.
  Check quantities, charges and tip before you tap <kbd>Publish check</kbd>.
  To correct or replace your check, open <kbd>View full receipt</kbd>.
 </>],
 ['Claim your share',<>
  Tap <kbd>+</kbd> for each item you’re covering. Sharing a dish? Tap <kbd>Share items</kbd>, choose equal shares and tap <kbd>Save splits</kbd>.
  Each person taps <kbd>+</kbd> to claim theirs. Tap <kbd>−</kbd> to release an item. <kbd>Your breakdown</kbd> opens automatically when everything is claimed.
  Totals can change until the check reconciles.
 </>],
 ['Juggling a few meals?',<>
  Tap <kbd>Forkcast</kbd> at the top to go Home. Under <strong>Your shared meals</strong>, tap a meal to pick up where you left off.
  Keep Friday pizza and Sunday brunch separate with <kbd>Create meal</kbd>. Use Edit meal details to name each one on <kbd>Overview</kbd> so it’s easy to spot.
 </>,'meals']
] as const

const splitPages=[
 ['One pizza, two friends',<>
  On <kbd>Split</kbd>, use the share icon to invite friends. Choose <kbd>Show QR code</kbd>, <kbd>Share meal</kbd> or <kbd>Copy link</kbd>. Your friend opens the link, joins by name and taps <kbd>Split</kbd>. Only one of you needs to enter the check.
 </>],
 ['Add the check',<>
  Choose <kbd>Enter items manually</kbd> or, on an approved device, <kbd>Take or choose a photo</kbd>. Trim personal details before you send it. For this example, enter one $12 pizza and $1 tax.
 </>],
 ['Check the math',<>
  The printed total is $13. Add a 20% tip on the $12 subtotal. That’s $2.40, bringing the group total to $15.40. Review the amounts and tap <kbd>Publish check</kbd>. Friends see the items, not the photo.
 </>],
 ['Divide the pizza',<>
  Before anyone claims the pizza, tap <kbd>Share items</kbd>. Tap <kbd>+</kbd> once to make 2 shares, then <kbd>Save splits</kbd>. Both $6 halves are still available. No protractor required.
 </>],
 ['Take your half',<>
  Under Available, each friend taps <kbd>+</kbd> once on the pizza. Your half moves to Your items. Tap <kbd>−</kbd> to give it back. To undo the split, release all shares first, then set the count back to 1 and save.
 </>],
 ['Each friend owes $7.70',<>
  <kbd>Your breakdown</kbd> shows your $6 half, $0.50 tax and $1.20 tip. Tap <kbd>−</kbd> to release a share. Totals can change until you see <strong>Check reconciled</strong>. Open <kbd>Group totals</kbd> to check everyone’s amounts.
 </>]
] as const

export function Guide({direct=false}:{direct?:boolean}){
 const modal=useRef<HTMLDialogElement>(null)
 const titleId=useId()
 const [step,setStep]=useState(0)
 const [split,setSplit]=useState(direct)
 const parentStep=useRef(0)
 const slides=split?splitPages:pages
 const [title,body,homeArt]=slides[step]
 // The four original illustrations sit between the two Home panels.
 const tile=split?step:step-1
 const position=homeArt ? (homeArt==='browser'?'left':'right')+' center'
  : (tile%2*100)+'% '+Math.floor(tile/2)*(split?50:100)+'%'
 function show(index:number,walkthrough=split){
  setSplit(walkthrough)
  setStep(index)
  if(modal.current)modal.current.scrollTop=0
 }
 return <>
  <button className={direct?"split-icon":"help-link"} aria-label={direct?"How to split":"Help"} title={direct?"How to split":"Help"} onClick={()=>{show(0,direct);modal.current?.showModal()}}>{direct?'?':'Help'}</button>
  <dialog ref={modal} className="guide" aria-labelledby={titleId}>
   <div className="guide-head">{split?'How to split a check':'How Forkcast works'}
    <button onClick={()=>modal.current?.close()}>Close</button>
   </div>
   <div className={split?'guide-art split-art':homeArt?'guide-art home-art':'guide-art'} aria-hidden="true"
    style={{backgroundPosition:position}}/>
   <div aria-live="polite" aria-atomic="true">
    <small>Step {step+1} of {slides.length}</small>
    <h2 id={titleId}>{title}</h2>
    <p>{body}</p>
   </div>
   {!split&&<button className="help-link" onClick={()=>{parentStep.current=step;show(0,true)}}>How to split a check</button>}
   <div className="guide-controls">
    {(step>0||(split&&!direct))&&<button onClick={()=>step?show(step-1):show(parentStep.current,false)}>Back</button>}
    <button className="primary" onClick={()=>step===slides.length-1?modal.current?.close():show(step+1)}>{step===slides.length-1?'Done':'Next'}</button>
   </div>
  </dialog>
 </>
}
