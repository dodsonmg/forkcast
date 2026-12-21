import {formatDate,type Choice} from './model';

export type DateOption = {date:string; votes: {participantId:string; choice:Choice}[]};
export function rankDates(options: readonly DateOption[]) {
 const rows = options.map(option => {
  const counts = {Yes:0, Maybe:0, No:0};
  for (const vote of option.votes) counts[vote.choice]++;
  return {...option, counts};
 }).sort((a,b)=>b.counts.Yes-a.counts.Yes || b.counts.Maybe-a.counts.Maybe || a.date.localeCompare(b.date));
 const top = rows[0];
 return rows.map(row=>({...row, leading: !!top && top.counts.Yes+top.counts.Maybe>0 && row.counts.Yes===top.counts.Yes && row.counts.Maybe===top.counts.Maybe}));
}

export function pollBounds(now = new Date()) {
 const shift = (days:number) => new Date(now.getTime()+days*86400000).toISOString().slice(0,10);
 return {min:shift(-29),max:shift(730)};
}

export function validDay(day:string, now = new Date()) {
 const {min,max} = pollBounds(now);
 const parsed = new Date(day+'T00:00:00Z');
 return day>=min && day<=max && Number.isFinite(+parsed) && parsed.toISOString().slice(0,10)===day;
}

export function dateSummary(rows:ReturnType<typeof rankDates>){
 const leaders=rows.filter(row=>row.leading).map(row=>formatDate(row.date));
 const voters=new Set(rows.flatMap(row=>row.votes.map(vote=>vote.participantId))).size;
 const summary=leaders.length
  ? (leaders.length===1?'Leading · ':'Tie · ')+leaders.join(' / ')
  : voters?'No leading date yet':'No votes yet';
 return {summary,voters};
}
