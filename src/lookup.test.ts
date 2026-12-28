import {test,expect} from 'vitest'
import {restaurants,searchURL} from './lookup'

test('only the search field and fixed filters go to the provider',()=>{
 const url=searchURL('https://search.example/api',' A&B #4 ')
 expect(url.searchParams.get('q')).toBe('A&B #4')
 expect(url.searchParams.getAll('osm_tag')).toContain('amenity:restaurant')
 expect(url.searchParams.get('limit')).toBe('8')
 for(const endpoint of ['http://example.org','https://user:pass@example.org','https://example.org/?key=test'])
  expect(()=>searchURL(endpoint,'test')).toThrow()
})
test('preserve distinct addresses and skip incomplete or duplicate results',()=>{
 const branch=(street:string)=>({properties:{name:'Cafe',street,city:'Boston'}})
 expect(restaurants({features:[null,{},branch(''),branch('A'),branch('B'),branch('A')]}))
  .toEqual(['Cafe — A, Boston','Cafe — B, Boston'])
 expect(()=>restaurants({error:'quota'})).toThrow()
})
