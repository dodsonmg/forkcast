import {describe,it,expect} from 'vitest';import {inviteFromHash,invitationToken,token} from './shared';describe('shared capabilities',()=>{it('uses 256-bit hex tokens',()=>{expect(token()).toMatch(/^[a-f0-9]{64}$/);expect(token()).not.toBe(token())});it('accepts only exact invitation fragments',()=>{const a='a'.repeat(64);expect(inviteFromHash('#meal='+a)).toBe(a);expect(inviteFromHash('#meal=short')).toBe('');expect(inviteFromHash('#meal='+a+'&participant=x')).toBe('')})});
it('accepts only complete invitations for this Forkcast deployment',()=>{
 const app=new URL('https://example.org/forkcast/?refresh=2');
 const id='a'.repeat(64);
 const hash='#meal='+id;
 for(const path of ['/forkcast/','/forkcast','/forkcast/index.html?v=4'])
  expect(invitationToken('  https://example.org'+path+hash+' ',app)).toBe(id);
 for(const prefix of ['','https://example.org/other/','https://example.org.evil/forkcast/','https://user@example.org/forkcast/','http://example.org/forkcast/'])
  expect(invitationToken(prefix+hash,app)).toBe('');
 expect(invitationToken(app.href+hash+'&participant=x',app)).toBe('');
});
