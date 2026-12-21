import {expect,it} from 'vitest';
import {runoff} from './runoff';
const count=(...votes:string[])=>runoff({options:[...'ABC'].map(id=>({id,name:id})),mine:[],ballots:votes.map(v=>[...v])});
it('transfers ballots instead of electing a plurality',()=>{
 const result=count('A','A','A','A','B','B','B','CB','CB');
 expect(result.rounds[0].out).toEqual(['C']);
 expect(result.winner).toBe('B');
});
it('excludes exhausted ballots from a continuing majority',()=>{
 const result=count('A','A','A','B','B','C');
 expect(result.rounds.map(r=>r.active)).toEqual([6,5]);
 expect(result.winner).toBe('A');
});
it('reports a final tie after zero votes drop out',()=>{
 expect(count('B','A').summary).toBe('Tie · A / B');
});
it('stops at an ambiguous elimination',()=>{
 expect(count('A','A','BC','CB').summary).toBe('Elimination tie · B / C');
});
it('does not elect without votes and ignores removed choices',()=>{
 expect(count().winner).toBe('');
 expect(count('XA','B','A').winner).toBe('A');
});
it('eliminates a safe tied group',()=>{
 const options=[...'ABCD'].map(id=>({id,name:id}));
 const result=runoff({options,mine:[],ballots:['A','A','A','B','B','B','CA','DA'].map(v=>[...v])});
 expect(result.rounds[0].out).toEqual(['C','D']);
 expect(result.winner).toBe('A');
});
