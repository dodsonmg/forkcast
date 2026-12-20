import {describe,it,expect} from 'vitest';
import {rankDates,type DateOption} from './datePoll';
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
