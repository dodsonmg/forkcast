import {expect,it} from 'vitest'
import {branchLabel,branchParts,normalizedLabel} from './branches'

it('preserves a manual middle dot and ignores blank branch labels',()=>{
 expect(branchParts('Cafe · Bar',false)).toEqual({name:'Cafe · Bar',branch:''})
 expect(branchLabel('Cafe','   ')).toBe('Cafe')
})
it('keeps multiple words and punctuation in branch labels',()=>{
 const label=branchLabel('Cafe','  North · Station')
 expect(branchParts(label,true)).toEqual({name:'Cafe',branch:'North · Station'})
 expect(normalizedLabel(label)).toBe(normalizedLabel(' Cafe  · north · station '))
})
