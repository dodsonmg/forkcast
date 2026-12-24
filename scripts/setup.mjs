import {readFileSync, writeFileSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {pathToFileURL} from 'node:url'
import {createInterface} from 'node:readline/promises'
import {hostedSite} from '../supabase/functions/meal/site.mjs'

export function installation(repo, address, raw) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9-]*\/[a-zA-Z0-9_.-]+$/.test(repo ?? '') || /\/\.{1,2}$/.test(repo))
    throw Error('Use your GitHub repository name in OWNER/REPO form.')
  const site = hostedSite(raw)
  const url = new URL(address)
  if (url.origin !== site.origin || address !== url.href || !/^\/(?:[a-zA-Z0-9_.-]+\/)*$/.test(url.pathname) ||
      url.username || url.password || url.search || url.hash || address.includes('?') || address.includes('#'))
    throw Error('Use the full HTTPS site URL with a trailing slash and no query or invitation.')
  const [owner, name] = repo.split('/')
  const host = owner.toLowerCase()+'.github.io'
  if (url.hostname.endsWith('.github.io') &&
      (url.host !== host || url.pathname !== (name.toLowerCase()===host ? '/' : '/'+name+'/')))
    throw Error('The Pages URL does not match the repository. Check the owner and path.')
  return {...site,repo,address,raw:JSON.stringify({projectRef:site.projectRef,origin:site.origin})}
}

export function readPlan(file='.env.site'){
  const env=parseEnv(readFileSync(file,'utf8'))
  return installation(env.FORKCAST_REPO,env.FORKCAST_URL,env.FORKCAST_SITE)
}

export function savePlan(plan,file='.env.site'){
  const {raw,repo,address}=plan
  writeFileSync(file,`FORKCAST_SITE='${raw}'\nFORKCAST_REPO=${repo}\nFORKCAST_URL=${address}\n`,{flag:'wx',mode:0o600})
}

export function targets({repo,address,projectRef,endpoint}){
  return `Repository  ${repo}\nWebsite     ${address}\nProject     ${projectRef}\nMeal API    ${endpoint}`
}

export function instructions({repo,projectRef,raw}){
  return `
1. Log in and confirm the repository and project are yours.
   gh auth login
   gh repo view ${repo}
   supabase login
   supabase link --project-ref ${projectRef}
   supabase db push --linked --dry-run

2. STOP and compare the dry run with supabase/migrations. Only proceed on
   the fresh project above. Stop if the linked project or history differs.
   supabase db push --linked
   supabase migration list --linked
   supabase secrets set --project-ref ${projectRef} 'FORKCAST_SITE=${raw}'
   supabase functions deploy meal --project-ref ${projectRef}

3. Select GitHub Actions as the Pages source in your repository settings.
   Enable workflows in your fork. Confirm main contains this release.
   gh variable set FORKCAST_SITE --repo ${repo} --body '${raw}'
   gh workflow run pages.yml --repo ${repo} --ref main

4. Wait for Test and deploy to finish at https://github.com/${repo}/actions
   Then run the two-person installation check. No AI key is needed.
   npm run verify:site

Run npm run setup -- --show to see these steps again. See docs/self-hosting.md.`
}

async function main(){
  if(process.argv[2]==='--show'){
    const plan=readPlan()
    console.log(targets(plan),instructions(plan))
    return
  }
  const rl=createInterface({input:process.stdin,output:process.stdout})
  const ask=async prompt=>(await rl.question(prompt)).trim()
  try{
    console.log('Forkcast setup · public settings only. Never enter a password or key.')
    console.log('Fork the repository and create a fresh project at https://supabase.com/dashboard/new first.')
    const repo=await ask('Your GitHub OWNER/REPO: ')
    const [owner,name]=repo.split('/')
    const host=owner.toLowerCase()+'.github.io'
    const suggested='https://'+host+'/'+(name?.toLowerCase()===host?'':name+'/')
    const address=await ask('Published site URL ['+suggested+']: ') || suggested
    const projectRef=await ask('Supabase project reference (20 letters): ')
    const plan=installation(repo,address,JSON.stringify({projectRef,origin:new URL(address).origin}))
    console.log(targets(plan))
    if(await ask('Save .env.site locally and show commands? [y/N] ')!=='y')return
    savePlan(plan)
    console.log(instructions(plan))
  }finally{rl.close()}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(error=>{
    console.error(error.code==='EEXIST'?'Kept existing .env.site. Use npm run setup -- --show or move it aside first.':
      error.code==='ENOENT'?'No .env.site found. Run npm run setup.':error.message)
    process.exitCode=1
  })
}
