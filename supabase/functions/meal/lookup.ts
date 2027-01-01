// Only send the query to Google. Reserve before dispatch, including failed calls.
export async function lookup(input:string,secret:string,reserve:()=>Promise<boolean>){
 if(!secret||!await reserve())return null
 const response=await fetch('https://places.googleapis.com/v1/places:autocomplete',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
  headers:{'Content-Type':'application/json','X-Goog-Api-Key':secret,
   'X-Goog-FieldMask':'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text'},
  body:JSON.stringify({input,includedPrimaryTypes:['restaurant','cafe','bar','bakery','meal_takeaway']})
 })
 if(!response.ok)throw Error('Lookup unavailable')
 const {suggestions=[]}=await response.json()
 const choices:{id:string,text:string,name:string}[]=[]
 for(const {placePrediction:p} of suggestions.slice(0,5)){
  const name=p?.structuredFormat?.mainText?.text
  if(typeof name==='string'&&name.trim()&&typeof p?.placeId==='string'&&/^[A-Za-z0-9_-]{1,255}$/.test(p.placeId)&&typeof p.text?.text==='string')
   choices.push({id:p.placeId,text:p.text.text,name:name.trim()})
 }
 return choices
}
