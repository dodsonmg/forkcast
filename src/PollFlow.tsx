import {useState,type ReactNode} from 'react';

export type FlowProps={
 voting:boolean;
 busy:boolean;
 stage:(voting:boolean)=>void;
};
type Props=FlowProps&{
 decision:ReactNode;
 decisionLink?:ReactNode;
 reopen:()=>void;
 count:number;
 ballotLabel:string;
 suggestions:ReactNode;
 ballot:ReactNode;
 results:ReactNode;
};

export function PollFlow({voting,busy,stage,decision,decisionLink,reopen,count,ballotLabel,suggestions,ballot,results}:Props){
 const [viewResults,setViewResults]=useState(false);
 if(decision)return <>
  <div className="panel tally"><small>Confirmed</small><h2>{decision}</h2>{decisionLink}</div>
  {count>0&&<details className="manage-places"><summary>View results</summary>{results}</details>}
  <button className="secondary" disabled={busy} onClick={reopen}>{count?'Reopen voting':'Reopen suggestions'}</button>
 </>;
 if(!voting)return <>
  <h2>Suggestions</h2>
  {suggestions}
  <button className="primary" disabled={!count||busy} onClick={()=>stage(true)}>Start voting</button>
  <p className="muted">Starts voting for everyone. Already decided? Set it on Overview.</p>
 </>;
 return <>
  <div className="choices">
   {[ballotLabel,'Results'].map((label,i)=><button key={label} className={viewResults===!!i?'active':''}
    aria-pressed={viewResults===!!i} onClick={()=>setViewResults(!!i)}>{label}</button>)}
  </div>
  {viewResults?results:ballot}
  <button className="secondary" disabled={busy} onClick={()=>stage(false)}>Reopen suggestions</button>
 </>;
}
