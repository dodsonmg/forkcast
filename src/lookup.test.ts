import {it,vi,expect,afterEach} from 'vitest'
import {lookup} from '../supabase/functions/meal/lookup'
afterEach(()=>vi.unstubAllGlobals())
it('does not dispatch without both a secret and a reservation',async()=>{
 const send=vi.fn()
 vi.stubGlobal('fetch',send)
 expect(await lookup('Cafe','',async()=>true)).toBeNull()
 expect(await lookup('Cafe','fake',async()=>false)).toBeNull()
 expect(send).not.toHaveBeenCalled()
})
it('limits Google autocomplete data to the place ID and transient display text',async()=>{
 const send=vi.fn().mockResolvedValue(Response.json({suggestions:[
  {placePrediction:{placeId:'ChIJ_example',text:{text:'Cafe, Bar & Grill, Town'},structuredFormat:{mainText:{text:'Cafe, Bar & Grill'}},extra:'discard'}},
  {queryPrediction:{}}
 ]}))
 vi.stubGlobal('fetch',send)
 expect(await lookup('Cafe','fake',async()=>true)).toEqual([{id:'ChIJ_example',text:'Cafe, Bar & Grill, Town',name:'Cafe, Bar & Grill'}])
 expect(send.mock.calls[0][1].headers['X-Goog-FieldMask']).toContain('suggestions.placePrediction.structuredFormat.mainText.text')
 expect(send).toHaveBeenCalledTimes(1)
 expect(JSON.parse(send.mock.calls[0][1].body).input).toBe('Cafe')
})
