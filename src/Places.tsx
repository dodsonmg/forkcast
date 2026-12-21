import {useState} from 'react';
import {runoff,type Poll} from './runoff';

type Props={
 poll:Poll;
 place:string;
 busy:boolean;
 change:(action:'suggest'|'removePlace'|'rank',payload:object)=>Promise<boolean>;
 select:(place:string)=>void;
};

export function Places({poll,place,busy,change,select}:Props){
 const [results,setResults]=useState(false);
 const [input,setInput]=useState('');
 const {mine,options,ballots}=poll;
 const {summary,name,rounds}=runoff(poll);
 const unranked=options.filter(o=>!mine.includes(o.id));
 const rank=(ids:string[])=>void change('rank',{ids});
 function move(index:number,step:number){
  const next=mine.slice();
  const [id]=next.splice(index,1);
  next.splice(index+step,0,id);
  rank(next);
 }
 async function add(){
  if(!input.trim()||busy)return;
  if(await change('suggest',{name:input.trim()}))setInput('');
 }
 return <section className="places">
  <div className="choices">
   <button aria-pressed={!results} className={!results?'active':''} onClick={()=>setResults(false)}>My Ranking</button>
   <button aria-pressed={results} className={results?'active':''} onClick={()=>setResults(true)}>Results</button>
  </div>
  <div className="panel tally">
   <strong>{summary}</strong>
   <small>{ballots.length} {ballots.length===1?'ballot':'ballots'} · Refresh meal for updates</small>
   {results&&rounds.map(({active,counts,out},i)=><div className="round" key={i}>
    <b>Round {i+1}</b> · {active} active · {ballots.length-active} exhausted
    {counts.map(({id,votes})=><div className="count" key={id}>
     <span>{name(id)}{out.includes(id)?' · eliminated':''}</span><b>{votes}</b>
    </div>)}
   </div>)}
   {results&&<p className="muted">A leader needs over half the active votes. When a choice drops out, each vote moves to its next ranked option. A ballot with none left is exhausted. An elimination tie stops the count if the tied group could catch the next choice.</p>}
  </div>
  {!results&&<>
   <form onSubmit={e=>{e.preventDefault();void add()}}>
    <label htmlFor="restaurant">Suggest a restaurant</label>
    <div className="suggest"><input id="restaurant" maxLength={100} required disabled={busy} value={input} onChange={e=>setInput(e.target.value)}/>
     <button className="active" disabled={busy||!input.trim()}>Add</button></div>
   </form>
   <h2>My choices</h2>
   <p className="muted">First choice at the top. Rank as many as you like. Changes save automatically.</p>
   {mine.map((id,i)=><div key={id} className="preference">
    <span>{i+1}. {name(id)}</span>
    <button disabled={busy||i===0} aria-label={'Move '+name(id)+' up'} onClick={()=>move(i,-1)}>↑</button>
    <button disabled={busy||i===mine.length-1} aria-label={'Move '+name(id)+' down'} onClick={()=>move(i,1)}>↓</button>
    <button disabled={busy} aria-label={'Unrank '+name(id)} onClick={()=>rank(mine.filter(x=>x!==id))}>−</button>
   </div>)}
   {!!unranked.length&&<h3>Unranked</h3>}
   {unranked.map(({id,name})=><button className="place-confirm" disabled={busy} key={id} onClick={()=>rank([...mine,id])}>
    <span>{name}</span><span>＋ Rank</span>
   </button>)}
  </>}
  <h2>Choose a restaurant</h2>
  {place&&<button className="place-confirm selected" disabled={busy} onClick={()=>select('')}><span>{place}</span><span>Unconfirm</span></button>}
  {options.filter(o=>o.name!==place).map(o=><button className="place-confirm" key={o.id} disabled={busy} onClick={()=>select(o.name)}>
   <span>{o.name}</span><span>Confirm</span>
  </button>)}
  <p className="muted">Already decided? Enter a restaurant directly on Overview.</p>
  {!!options.length&&<details className="manage-places"><summary>Manage suggestions</summary>
   {options.map(o=><div key={o.id} className="remove-row"><span>{o.name}</span>
    <button disabled={busy} className="remove-button" aria-label={'Remove '+o.name} onClick={()=>{
     if(confirm('Remove '+o.name+' from everyone’s rankings? The confirmed restaurant stays unchanged.'))void change('removePlace',{id:o.id});
    }}>Remove</button>
   </div>)}
  </details>}
 </section>
}
