import {describe,it,expect} from 'vitest';
import {dateSummary,rankDates,type DateOption} from './datePoll';
import type {Choice} from './model';
const option=(date:string,...choices:Choice[]):DateOption=>({date,votes:choices.map((choice,i)=>({participantId:String(i),choice}))});
describe('shared date poll',()=>{
 it('prioritizes Yes then Maybe, not No',()=>{
  const rows=rankDates([option('2027-01-01','Maybe','Maybe'),option('2027-01-02','Yes','No'),option('2027-01-03','Yes','Maybe')]);
  expect(rows.map(r=>r.date)).toEqual(['2027-01-03','2027-01-02','2027-01-01']);
  expect(rows.map(r=>r.leading)).toEqual([true,false,false]);
 });
 it('keeps tied leaders visible and sorts dates deterministically',()=>{
  const rows=rankDates([option('2027-01-02','Yes','No'),option('2027-01-01','Yes')]);
  expect(rows.map(r=>r.date)).toEqual(['2027-01-01','2027-01-02']);
  expect(rows.every(r=>r.leading)).toBe(true);
 });
 it('does not recommend dates without positive votes',()=>{
  expect(rankDates([])).toEqual([]);
  expect(rankDates([option('2027-01-01'),option('2027-01-02','No')]).every(r=>!r.leading)).toBe(true);
 });
 it('does not mutate inputs and counts each choice',()=>{
  const input=[option('2027-01-02','Yes','Maybe','No'),option('2027-01-01','Yes','Yes')];
  const before=JSON.stringify(input);
  expect(rankDates(input)[1].counts).toEqual({Yes:1,Maybe:1,No:1});
  expect(JSON.stringify(input)).toBe(before);
 });
});

import {validDay} from './datePoll';
import {formatDate} from './model';
it('uses whole UTC calendar days including leap years',()=>{
 const now=new Date('2028-03-01T23:59:59Z');
 expect(validDay('2028-02-01',now)).toBe(true);
 for(const day of ['2028-01-31','2028-02-30','2028-2-2','2031-01-01',''])expect(validDay(day,now)).toBe(false);
 expect(formatDate('2028-02-29')).toBe('Tue, Feb 29, 2028');
});
it('distinguishes unanswered from No',()=>{
 expect(rankDates([option('2027-01-01'),option('2027-01-02','No')]).map(r=>r.counts.No)).toEqual([0,1]);
});
it('counts each voter once and distinguishes all No from no responses',()=>{
 expect(dateSummary(rankDates([]))).toEqual({summary:'No votes yet',voters:0});
 const rows=rankDates([option('2027-01-01','No'),option('2027-01-02','No')]);
 expect(dateSummary(rows)).toEqual({summary:'No leading date yet',voters:1});
});
