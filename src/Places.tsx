import {MapLink,RestaurantLookup,type LookupAuth} from './RestaurantLookup'
import {branchParts,normalizedLabel} from './branches'
import {useState} from 'react';
import {runoff,type Poll} from './runoff';

import {PollFlow,type FlowProps} from './PollFlow';
type Props=FlowProps&{
 auth?:LookupAuth;googleId?:string;poll:Poll;
 place:string;
 busy:boolean;
 change:(action:'suggest'|'removePlace'|'rank',payload:object)=>Promise<boolean>;
 select:(place:string,id?:string)=>void;
};

function Venue({label,linked}:{label:string;linked?:string}){
 const {name,branch}=branchParts(label,!!linked)
 return branch?<span className="venue">{name}<small>{branch}</small></span>:<>{name}</>
}

export function Places({auth,googleId,poll,place,busy,change,select,voting,stage}:Props){

 const [link,setLink]=useState<string>();
 const [input,setInput]=useState('');
 const {mine,options,ballots}=poll;
 const duplicate=link&&options.find(o=>poll.links?.[o.id]===link);
 const sameName=!!link&&options.some(o=>{
  const other=branchParts(o.name,!!poll.links?.[o.id])
  return normalizedLabel(o.name)===normalizedLabel(input)||normalizedLabel(other.name)===normalizedLabel(input)
 })
 const directions=(id:string,label:string)=><MapLink id={poll.links?.[id]} label={label}/>
 const [drag,setDrag]=useState<{id:string,order:string,start:number,offset:number,to:number}|null>(null);
 const order=mine.join(',');
 const active=drag?.order===order?drag:null;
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
  if(!input.trim()||busy||duplicate||sameName)return;
  if(await change('suggest',{name:input.trim(),googleId:link})){setInput('');setLink(undefined)}
 }
 return <section className="places">
  <PollFlow decisionLink={<MapLink id={googleId} label={place}/>} voting={voting} stage={stage} busy={busy} decision={place&&<Venue label={place} linked={googleId}/>} reopen={()=>select('')}
   count={options.length} ballotLabel="My Ranking"
   suggestions={<>
   <form className="panel" onSubmit={e=>{e.preventDefault();void add()}}>
    <RestaurantLookup required auth={auth} id={link} label={input} busy={busy} listed={Object.values(poll.links??{})}
     link={(id,name)=>{setLink(id);setInput(name)}}/>
     {duplicate&&<p role="status">This location is already listed as “{duplicate.name}”.</p>}
     {sameName&&!duplicate&&<p role="status">That name is already listed. Add a different location label for this branch.</p>}
     <button className="primary" disabled={busy||!input.trim()||!!duplicate||sameName}>Add restaurant</button>
   </form>
    {options.map(o=><div key={o.id} className="remove-row panel"><span><Venue label={o.name} linked={poll.links?.[o.id]}/></span>
     <button disabled={busy} className="remove-button" aria-label={'Remove '+o.name} onClick={()=>{
      if(confirm('Remove '+o.name+' from everyone’s rankings?'))void change('removePlace',{id:o.id});
     }}>Remove</button>
     {directions(o.id,o.name)}
    </div>)}
   </>}
   ballot={<>
   <h2>My choices</h2>
   <p className="muted">First choice at the top. Drag a name or use the arrows to reorder. Changes save automatically.</p>
   {mine.map((id,i)=><div key={id} className="preference"
    style={active?.id===id?{transform:'translateY('+active.offset+'px)',zIndex:1,boxShadow:'0 4px 16px #17392633'}:undefined}
    data-drop={active&&active.to===i&&active.id!==id?(i>mine.indexOf(active.id)?'after':'before'):undefined}>
    <span className="rank-name"
     onPointerDown={e=>{
      if(busy||!e.isPrimary||e.button!==0||mine.length<2)return
      e.currentTarget.setPointerCapture(e.pointerId)
      setDrag({id,order,start:e.clientY,offset:0,to:i})
     }}
     onPointerMove={e=>{
      if(active?.id!==id||!e.currentTarget.hasPointerCapture(e.pointerId))return
      const rows=e.currentTarget.closest('.places')!.querySelectorAll('.preference')
      let to=i
      rows.forEach((row,j)=>{
       const box=row.getBoundingClientRect(),middle=box.top+box.height/2
       if(j<i&&e.clientY<=middle)to=Math.min(to,j)
       if(j>i&&e.clientY>=middle)to=Math.max(to,j)
      })
      setDrag({...active,offset:e.clientY-active.start,to})
     }}
     onPointerUp={e=>{
      if(!e.currentTarget.hasPointerCapture(e.pointerId))return
      setDrag(null)
      if(active?.id===id&&!busy&&active.to!==i)move(i,active.to-i)
     }}
     onLostPointerCapture={()=>setDrag(null)}
    ><span>{i+1}. <Venue label={name(id)} linked={poll.links?.[id]}/></span></span>
    <button disabled={busy||i===0} aria-label={'Move '+name(id)+' up'} onClick={()=>move(i,-1)}>↑</button>
    <button disabled={busy||i===mine.length-1} aria-label={'Move '+name(id)+' down'} onClick={()=>move(i,1)}>↓</button>
    <button disabled={busy} aria-label={'Unrank '+name(id)} onClick={()=>rank(mine.filter(x=>x!==id))}>−</button>
    {directions(id,name(id))}
   </div>)}
   {!!unranked.length&&<h3>Unranked</h3>}
   {unranked.map(({id,name})=><div key={id}><button className="place-confirm" disabled={busy} onClick={()=>rank([...mine,id])}>
    <span><Venue label={name} linked={poll.links?.[id]}/></span><span>＋ Rank</span>
   </button>{directions(id,name)}</div>)}
  </>}
   results={<>
  <div className="panel tally">
   <strong>{summary}</strong>
   <small>{ballots.length} {ballots.length===1?'ballot':'ballots'} · Updates automatically</small>
   {rounds.map(({active,counts,out},i)=><div className="round" key={i}>
    <b>Round {i+1}</b> · {active} active · {ballots.length-active} exhausted
    {counts.map(({id,votes})=><div className="count" key={id}>
     <span><Venue label={name(id)} linked={poll.links?.[id]}/>{out.includes(id)?' · eliminated':''}</span><b>{votes}</b>
    </div>)}
   </div>)}
   <p className="muted">A leader needs over half the active votes. When a choice drops out, each vote moves to its next ranked option. A ballot with none left is exhausted. An elimination tie stops the count if the tied group could catch the next choice.</p>
  </div>
   {!place&&<>
    <h2>Choose a restaurant</h2>
    {options.map(o=><div key={o.id}><button className="place-confirm" disabled={busy} onClick={()=>select(o.name,poll.links?.[o.id])}>
     <span><Venue label={o.name} linked={poll.links?.[o.id]}/></span><span>Confirm</span>
    </button>{directions(o.id,o.name)}</div>)}
   </>}
   </>}
  />
 </section>
}
