export type Poll={links?:Record<string,string>;options:{id:string;name:string}[];mine:string[];ballots:string[][]};
type Round={counts:{id:string;votes:number}[];active:number;out:string[]};

export function runoff({options,ballots}:Poll){
 let remaining=options.map(p=>p.id);
 const rounds:Round[]=[];
 let winner='';
 let tied:string[]=[];
 while(remaining.length){
  const first=ballots.map(ids=>ids.find(id=>remaining.includes(id))).filter(Boolean);
  if(!first.length)break;
  const counts=remaining.map(id=>({id,votes:first.filter(v=>v===id).length}))
   .sort((a,b)=>b.votes-a.votes);
  const round:Round={counts,active:first.length,out:[]};
  rounds.push(round);
  if(counts[0].votes*2>first.length){winner=counts[0].id;break}
  const min=counts[counts.length-1].votes;
  const low=counts.filter(c=>c.votes===min).map(c=>c.id);
  const next=counts[counts.length-low.length-1];
  // Never pick a loser by name or suggestion order.
  if(!next||min*low.length>=next.votes){tied=low;break}
  round.out=low;
  remaining=remaining.filter(id=>!low.includes(id));
 }
 const name=(id:string)=>options.find(o=>o.id===id)!.name;
 const summary=winner?'Leading · '+name(winner):!tied.length?'No rankings yet':
  (tied.length===remaining.length?'Tie · ':'Elimination tie · ')+tied.map(name).join(' / ');
 return {winner,rounds,tied,summary,name};
}
