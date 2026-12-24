import {useEffect,useState} from 'react'
import {deviceToken} from './device'

type Entry={id:string,name:string,kind:'trusted'|'owner'|'guest',expires:string}
type Board={paused:boolean,enabled:boolean,day:number,month:number,pending:Entry[],devices:(Entry&{current:boolean,uses:number,remaining:number})[]}
const hex=/^[a-f0-9]{64}$/
const base=()=>location.origin+location.pathname
export function inviteCode(value:string,app=base()){
 try{
  const url=new URL(value.trim())
  const code=url.hash.slice(6)
  return !url.username&&!url.password&&url.origin+url.pathname===app&&!url.search&&url.hash.startsWith('#scan=')&&hex.test(code)?code:''
 }catch{return ''}
}
async function access(endpoint:string,command:string,args:object={}){
 const device_token=deviceToken(command==='redeem')
 if(!device_token)throw Error('storage')
 const r=await fetch(endpoint+'/access',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({command,args,device_token}),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error(r.status===403?'denied':'failed')
 return r.json()
}

export function Redeem({endpoint,link='',close}:{endpoint:string,link?:string,close?:()=>void}){
 const [value,set]=useState(link)
 const [status,say]=useState('')
 const [busy,wait]=useState(false)
 const [done,finish]=useState(false)
 async function accept(){
  wait(true)
  try{
   const result=await access(endpoint,'redeem',{code:inviteCode(value)})
   say(result.kind==='trusted'?'Trusted scanning enabled until revoked.':'Guest scanning enabled for 7 days or 10 scans, whichever comes first.')
   finish(true);set('');window.dispatchEvent(new Event('forkcast-scan-access-changed'))
  }catch(e){
   say(e instanceof Error&&e.message==='denied'?'This link is expired, used, canceled or unavailable for this browser. Check scan access before requesting another.':'Could not verify enrollment. Check browser storage and your connection, then check scan access.')
  }finally{wait(false)}
 }
 return <div>
 {!done&&<>
 <p><strong>Accept within 24 hours of link creation.</strong> You can scan later. No receipt is needed now.</p>
 <p>This link works once. Scanning will be enabled only in this browser or app.</p>
 {link&&<p>Prefer the Home Screen app? Before accepting, copy the original link and paste it there under <strong>Split → More options → Scan access → Use a private scan link</strong>.</p>}
 {!link&&<label>Private scan link<input type="password" autoComplete="off" value={value} onChange={e=>set(e.target.value)}/></label>}
 <button type="button" className="primary" disabled={busy||!inviteCode(value)} onClick={accept}>Accept and enable scanning here</button></>}
 {status&&<p role="status">{status}</p>}
 {close&&<button className="secondary" disabled={busy} onClick={close}>{done?'Done':'Cancel'}</button>}
 </div>
}

export function Management({endpoint,home}:{endpoint:string,home:boolean}){
 const [link,setLink]=useState('')
 const [owner,show]=useState(false)
 const [open,toggle]=useState(false)
 useEffect(()=>{
  const check=()=>{
   if(inviteCode(location.href)){
    setLink(location.href)
    history.replaceState(null,'',location.pathname)
   }else if(location.hash)setLink('')
  }
  check();window.addEventListener('hashchange',check)
  return ()=>window.removeEventListener('hashchange',check)
 },[])
 useEffect(()=>{
  let live=true
  if(home&&deviceToken(false))void access(endpoint,'dashboard').then(()=>{if(live)show(true)}).catch(()=>{if(live)show(false)})
  if(!home)toggle(false)
  return ()=>{live=false}
 },[endpoint,home])
 if(link)return <section className="panel"><h2>Scan invitation</h2><Redeem key={link} link={link} endpoint={endpoint} close={()=>setLink('')}/></section>
 if(!home||!owner)return null
 return open?<Dashboard endpoint={endpoint} close={()=>toggle(false)}/>:<button className="secondary manage" onClick={()=>toggle(true)}>Manage Forkcast</button>
}

const cost=(micros:number)=>'$'+(micros/1e6).toFixed(4)
function Dashboard({endpoint,close}:{endpoint:string,close:()=>void}){
 const [board,set]=useState<Board>()
 const [busy,wait]=useState(false)
 const [error,say]=useState('')
 const [label,name]=useState('')
 const [kind,choose]=useState('guest')
 const [approval,identify]=useState('')
 const [url,issue]=useState('')
 async function run(command='dashboard',args:object={}){
  wait(true);say('');issue('')
  try{
   const {code,...next}=await access(endpoint,command,args)
   set(next as Board)
   if(code)issue(base()+'#scan='+code)
   if(command==='owner'||code){name('');identify('');choose('guest')}
  }catch{
   set(undefined);say('Could not verify this change or your access. Refresh before retrying.')
  }finally{wait(false)}
 }
 useEffect(()=>{void run()},[endpoint])
 return <section className="panel admin">
 <h2>Manage Forkcast</h2>
 <fieldset disabled={busy}>
 <div className="invite-actions"><button onClick={()=>run()}>Refresh</button><button onClick={close}>Close</button></div>
 {busy&&<p role="status">Checking…</p>}{error&&<p role="alert">{error}</p>}
 {board&&<>
 <h3>{!board.enabled?'Scanning disabled on server':board.paused?'Scanning paused':'Scanning enabled'}</h3>
 <p>Last 24 hours · {cost(board.day)} / $0.10<br/>Last 31 days · {cost(board.month)} / $1.00</p>
 <small>Includes reserved costs. Provider billing may differ.</small>
 <button className="secondary" onClick={()=>confirm(board.paused?'Resume scanning for approved devices?':'Pause new scans for everyone?')&&run('pause',{paused:!board.paused})}>{board.paused?'Resume scanning':'Pause scanning'}</button>
 <h3>Devices · scans in 31 days</h3>
 {board.devices.map(d=><div className="admin-row" key={d.id}>
 <strong>{d.name}{d.current?' (this browser)':''}</strong>
 <div>{d.kind} · {d.uses} scans</div>
 {d.expires&&<small>{d.remaining} left · expires {new Date(d.expires).toLocaleString()}</small>}
 {!d.current&&<button className="secondary" onClick={()=>confirm('Revoke '+d.name+' permanently? This also cancels their pending links.')&&run('revoke',{id:d.id})}>Revoke {d.name}</button>}
 </div>)}
 <h3>Approve a device</h3>
 <label>Device name<input maxLength={48} value={label} onChange={e=>name(e.target.value)}/></label>
 <label>Access<select value={kind} onChange={e=>choose(e.target.value)}>
 <option value="guest">Guest · 7 days or 10 scans</option>
 <option value="trusted">Trusted · until revoked</option>
 <option value="owner">My other device · owner</option>
 </select></label>
 {kind==='owner'?<>
 <label>Approval ID from your own device<input autoComplete="off" value={approval} onChange={e=>identify(e.target.value.trim())}/></label>
 <button className="primary" disabled={!label.trim()||!hex.test(approval)} onClick={()=>confirm('Give '+label+' full owner control, including revoking this browser? Verify the approval ID on your own device first.')&&run('owner',{label,approval})}>Grant owner access</button>
 </>:<button className="primary" disabled={!label.trim()} onClick={()=>run('invite',{label,kind})}>Create private link</button>}
 {url&&<><p>Share privately. One use within 24 hours. Copy before leaving or refreshing.</p>
 <label>Scan invitation<input readOnly value={url} onFocus={e=>e.target.select()}/></label>
 <button className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(url);alert('Link copied.')}catch{alert('Select and copy the link above.')}}}>Copy private link</button></>}
 {board.pending.length>0&&<h3>Pending invitations</h3>}
 {board.pending.map(i=><div key={i.id} className="admin-row">{i.name} · {i.kind} · expires {new Date(i.expires).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}
 <button className="secondary" onClick={()=>run('cancel',{id:i.id})}>Cancel link for {i.name}</button></div>)}
 </>}
 </fieldset></section>
}
