import {useState} from 'react';
import {dateSummary,pollBounds,rankDates,validDay,type DateOption} from './datePoll';
import {formatDate,type Choice} from './model';

import {PollFlow,type FlowProps} from './PollFlow';
type Props=FlowProps&{
 meal:{options:DateOption[];participants:{id:string;name:string}[];you:string;date:string};
 busy:boolean;
 pending:boolean;
 save:(date:string,choice?:Choice)=>Promise<void>;
 confirm:(date:string)=>void;
};
const choices:Choice[]=['Yes','Maybe','No'];

export function DateCards({meal,busy,pending,save,confirm,voting,stage}:Props){
 const [expanded,setExpanded]=useState<Record<string,boolean>>({});
 const [day,setDay]=useState('');
 const [status,setStatus]=useState<Record<string,string>>({});
 const rows=rankDates(meal.options);
 const {summary,voters}=dateSummary(rows);
 const duplicate=rows.some(r=>r.date===day);
 async function submit(date:string,choice?:Choice){
  const key=choice?date:'proposal';
  const report=(message:string)=>setStatus(previous=>({...previous,[key]:message}));
  report('Saving…');
  try{
   await save(date,choice);
   report(choice?'Vote saved.':'Date added.');
   if(!choice)setDay('');
  }catch(error){
   report(error instanceof Error?error.message:'Save failed. Please retry.');
  }
 }
 return <PollFlow voting={voting} stage={stage} busy={busy||pending} decision={formatDate(meal.date)}
  reopen={()=>confirm('')} count={rows.length} ballotLabel="My votes"
  suggestions={<>
  <form className="panel" onSubmit={e=>{e.preventDefault();if(validDay(day)&&!duplicate)void submit(day)}}>
   <label>Suggest a date<input type="date" {...pollBounds()} required value={day}
    disabled={status.proposal==='Saving…'} onChange={e=>{setDay(e.target.value);setStatus({...status,proposal:''})}}/></label>
   <button className="primary" disabled={busy||!validDay(day)||duplicate||status.proposal==='Saving…'}>Add date</button>
   <div role="status">{duplicate?'Already in the poll.':status.proposal}</div>
  </form>

   {meal.options.map(row=><article key={row.date} className="panel" aria-label={row.date}>{formatDate(row.date)}</article>)}
  </>}
  ballot={<>
   <p className="muted">Votes save automatically.</p>
   {meal.options.map(row=>{
    const mine=row.votes.find(v=>v.participantId===meal.you)?.choice;
    return <article className="panel poll" key={row.date} aria-label={row.date}>
     <h3>{formatDate(row.date)}</h3>
     <div className="choices">{choices.map(choice=>
      <button key={choice} aria-pressed={mine===choice} className={mine===choice?'active':''}
       disabled={busy||status[row.date]==='Saving…'} onClick={()=>void submit(row.date,choice)}>
       {choice}
      </button>)}</div>
     <div role="status" className={status[row.date]==='Vote saved.'?'poll-saved':''}>{status[row.date]}</div>
    </article>
   })}
  </>}
  results={<>
  <div className="panel tally" role="status" aria-label="Date results">
   <strong>{summary}</strong>
   <small>{voters} {voters===1?'voter':'voters'} · Refresh meal for updates</small>
  </div>
   {rows.map(row=><article className="panel poll" key={row.date} aria-label={row.date}>
    <div className="poll-head">
     <h3>{formatDate(row.date)}{row.leading&&<small>Leading</small>}</h3>
     <button aria-expanded={!!expanded[row.date]} onClick={()=>setExpanded({...expanded,[row.date]:!expanded[row.date]})}>
      {expanded[row.date]?'Hide votes':'See votes'}
     </button>
     {!meal.date&&<button disabled={busy||pending||!validDay(row.date)}
      aria-label="Confirm date" onClick={()=>confirm(row.date)}>Confirm</button>}
    </div>
    <div>{choices.map(choice=>choice+' '+row.counts[choice]).join(' · ')}</div>
    {expanded[row.date]&&choices.map(choice=>
     <p key={choice}><b>{choice}</b> · {meal.participants.filter(p=>row.votes.some(v=>v.choice===choice&&v.participantId===p.id)).map(p=>p.name).join(', ')||'—'}</p>
    )}
   </article>)}
  </>}
 />;
}
