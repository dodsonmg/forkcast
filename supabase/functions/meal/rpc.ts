// PostgREST returns no JSON for a successful void function. Keep required
// JSON parsing for authorization, reservations and event snapshots.
export async function rpcResult(name:string, response:Response){
 if(!response.ok)throw new Error('Database request failed')
 if(name==='settle_scan')return null
 return await response.json()
}
