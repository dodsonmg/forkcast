import {afterEach,expect,it,vi} from 'vitest'
import {clearPrototypeMeals,formatDate} from './model'

afterEach(()=>vi.unstubAllGlobals())

it('formats date-only values without timezone shifts',()=>{
 expect(formatDate('2026-12-22')).toBe('Tue, Dec 22, 2026')
 expect(formatDate('2027-01-20')).toBe('Wed, Jan 20, 2027')
 expect(formatDate('')).toBe('')
})

it.each(['[]','[{"demo":true},{"demo":false}]','broken JSON'])('clears only the legacy store even on repeated starts (%s)',legacy=>{
 const retained=['forkcast.shared.v1','forkcast.displayName','forkcast.scan-device.v1','unrelated']
 const data=new Map(retained.map(k=>[k,k]))
 data.set('forkcast.meals.v1',legacy)
 vi.stubGlobal('localStorage',{removeItem:(key:string)=>data.delete(key)})
 clearPrototypeMeals()
 clearPrototypeMeals()
 expect([...data.keys()]).toEqual(retained)
})

it('allows startup without storage access',()=>{
 vi.stubGlobal('localStorage',{removeItem(){throw Error('blocked')}})
 expect(clearPrototypeMeals).not.toThrow()
})
