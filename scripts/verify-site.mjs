import {execFileSync} from 'node:child_process'
import {randomBytes,randomUUID} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {createInterface} from 'node:readline/promises'
import {hostedSite} from '../supabase/functions/meal/site.mjs'
import {readPlan,targets} from './setup.mjs'

const options=()=>({redirect:'error',signal:AbortSignal.timeout(15000)})
const token=()=>randomBytes(32).toString('hex')

export function checkVariable(plan,raw){
  const configured=hostedSite(raw)
  if(configured.origin!==plan.origin || configured.endpoint!==plan.endpoint)
    throw Error('GitHub FORKCAST_SITE differs from the local plan. Check the release and health workflow target.')
}

export async function checkFrontend({address,origin,endpoint},request=fetch){
  const page=await request(address,options())
  if(!page.ok)throw Error('Website unavailable. Check the Pages URL and deployment.')
  const src=(await page.text()).match(/<script\b[^>]*\bsrc="(\.\/assets\/index-[\w-]+\.js)"/)?.[1]
  if(!src)throw Error('Forkcast entry script missing. Check the published path.')
  const asset=await request(new URL(src,address),options())
  const bundle=await asset.text()
  if(!asset.ok || !bundle.includes(JSON.stringify(endpoint)) || !bundle.includes(JSON.stringify(origin)))
    throw Error('Published app does not match the planned API and frontend origin. Check the build configuration.')
}

export async function checkMeal({origin,endpoint},request=fetch){
  const event_token=token(), host=token(), guest=token()
  async function call(action,participant_token,payload={},expected=200){
    const scan=action==='scan'
    const response=await request(endpoint+(scan?'/scan':''),{
      ...options(),method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
      body:JSON.stringify({action,event_token,participant_token,payload})
    })
    const data=await response.json()
    if(![origin,'*'].includes(response.headers.get('access-control-allow-origin')))
      throw Error('Check the Edge Function origin setting.')
    if(response.status!==expected || (scan && !['disabled','unavailable'].includes(data.error)))
      throw Error(action+' returned unexpected result (HTTP '+response.status+').')
    return data
  }
  let failure
  try{
    const a=await call('create',host,{name:'Forkcast installation check',display_name:'Host'})
    const b=await call('join',guest,{display_name:'Guest'})
    if(!a.you || !b.you || a.you===b.you || b.participants.length!==2)throw Error('Expected two distinct diners.')
    const permission=await call('scan',host,{},403)
    const item={id:randomUUID(),name:'Tea',qty:1,unit:100,gross:100,discount:0}
    const bill={items:[item],subtotal:100,discount:0,taxIncluded:false,tax:0,service:0,gratuity:0,total:100}
    const {receipt}=await call('publishReceipt',host,{bill,version:0,tip:0})
    await call('claim',guest,{line:item.id,qty:1,previous:0,version:receipt.version})
    const saved=(await call('get',host)).receipt
    const [claim]=saved.claims
    if(saved.bill.total!==100 || saved.claims.length!==1 || claim.actor!==b.you || claim.line!==item.id || claim.qty!==1)
      throw Error('Manual item claim was not saved correctly.')
    return permission.error
  }catch(error){
    failure=error
    throw error
  }finally{
    // A lost create response can still mean the synthetic meal was saved.
    try{
      await call('close',host)
      await call('get',host,{},404)
    }catch{
      throw Error((failure ? failure.message+' ' : '')+'Could not confirm synthetic meal cleanup. Check the API before retrying.')
    }
  }
}

export async function verify(plan,raw,confirm,request=fetch){
  checkVariable(plan,raw)
  await checkFrontend(plan,request)
  if(await confirm()!==plan.projectRef)throw Error('Canceled before contacting the meal API.')
  return checkMeal(plan,request)
}

async function main(){
  const plan=readPlan()
  console.log(targets(plan))
  console.log('Checking the GitHub variable used by Pages and scheduled health checks.')
  let raw
  try{
    raw=execFileSync('gh',['api','repos/'+plan.repo+'/actions/variables/FORKCAST_SITE','--jq','.value'],{
      encoding:'utf8',timeout:20000,stdio:['ignore','pipe','pipe']
    })
  }catch{throw Error('Cannot read FORKCAST_SITE. Check gh auth status and repository variable access.')}
  const permission=await verify(plan,raw,async()=>{
    console.log('Published frontend and GitHub setting match. No meal created yet.')
    const rl=createInterface({input:process.stdin,output:process.stdout})
    try{
      return await rl.question('Create and delete one synthetic meal here? Type the project reference to confirm: ')
    }finally{rl.close()}
  })
  console.log('Verified two diners, manual publication, claim and deletion.')
  console.log(permission==='disabled'?'Scanning is off.':'Scanning requires permission for a new device.')
  console.log('No photo or paid scan was sent.')
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(error=>{
    console.error(error.code==='ENOENT'?'Run npm run setup first.':error.message)
    process.exitCode=1
  })
}
