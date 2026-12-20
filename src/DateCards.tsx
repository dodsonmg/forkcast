import {useState} from 'react';
import {pollBounds,rankDates,validDay,type DateOption} from './datePoll';
import {formatDate,type Choice} from './model';

type Props={
 meal:{options:DateOption[];participants:{id:string;name:string}[];you:string;date:string};
 busy:boolean;
 pending:boolean;
 save:(date:string,choice?:Choice)=>Promise<void>;
 confirm:(date:string)=>void;
};
const choices:Choice[]=['Yes','Maybe','No'];

export function DateCards({meal,busy,pending,save,confirm}:Props){
 const [day,setDay]=useState('');
 const [status,setStatus]=useState<Record<string,string>>({});
 const rows=rankDates(meal.options);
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
 return <>
  <form className="panel" onSubmit={e=>{e.preventDefault();if(validDay(day)&&!duplicate)void submit(day)}}>
   <label>Suggest a date<input type="date" {...pollBounds()} required value={day}
    disabled={status.proposal==='Saving…'} onChange={e=>{setDay(e.target.value);setStatus({...status,proposal:''})}}/></label>
   <button className="primary" disabled={busy||!validDay(day)||duplicate||status.proposal==='Saving…'}>Add date</button>
   <div role="status">{duplicate?'Already in the poll.':status.proposal}</div>
  </form>
  <h2>Availability</h2>
  <p className="muted">Votes save automatically. Refresh to see other responses. You can also set a date directly on Overview.</p>
  {rows.map(row=>{
   const mine=row.votes.find(v=>v.participantId===meal.you)?.choice;
   const confirmed=row.date===meal.date;
   return <article className="panel poll" key={row.date} aria-label={row.date}>
    <h3>{formatDate(row.date)}</h3>
    {row.leading&&<strong>Leading</strong>}
    <div className="choices">{choices.map(choice=>
     <button key={choice} aria-pressed={mine===choice} className={mine===choice?'active':''}
      disabled={busy||status[row.date]==='Saving…'} onClick={()=>void submit(row.date,choice)}>
      {choice} {row.counts[choice]}
     </button>)}</div>
    <div role="status">{status[row.date]||(!mine?'No response yet':'Your vote · '+mine)}</div>
    <details><summary>See votes</summary>{choices.map(choice=>
     <p key={choice}><b>{choice}</b> · {meal.participants.filter(p=>row.votes.some(v=>v.choice===choice&&v.participantId===p.id)).map(p=>p.name).join(', ')||'—'}</p>
    )}</details>
    <button className="secondary" disabled={confirmed||busy||pending||!validDay(row.date)}
      onClick={()=>confirm(row.date)}>{confirmed?'Confirmed':'Confirm date'}</button>
   </article>
  })}
 </>
}
