import type {Choice} from './model';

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
