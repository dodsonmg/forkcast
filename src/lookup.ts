export function searchURL(endpoint:string, query:string){
 const url=new URL(endpoint)
 if(url.username||url.password||url.search||url.hash||
    (url.protocol!=='https:'&&url.origin!=='http://127.0.0.1:4173'))throw Error('Invalid lookup endpoint')
 url.searchParams.set('q',query.trim())
 url.searchParams.set('limit','8')
 for(const type of ['restaurant','cafe','fast_food','pub','bar','food_court'])
  url.searchParams.append('osm_tag','amenity:'+type)
 return url
}

export function restaurants(data:unknown){
 if(!data||typeof data!=='object'||!('features' in data)||!Array.isArray(data.features))throw Error('Invalid results')
 const choices=new Set<string>()
 for(const feature of data.features.slice(0,8)){
  const p=feature?.properties
  if(!p||typeof p!=='object')continue
  const field=(key:string)=>typeof p[key]==='string'?p[key].replace(/\s+/g,' ').trim():''
  const street=[field('housenumber'),field('street')].filter(Boolean).join(' ')
  const address=[street,field('city')||field('district'),field('state'),field('postcode'),field('country')].filter(Boolean).join(', ')
  if(field('name')&&street&&field('street'))choices.add(field('name')+' — '+address)
 }
 return [...choices]
}
