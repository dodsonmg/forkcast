import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {build} from 'vite'
import {installation,readPlan,savePlan,instructions} from './setup.mjs'
import {checkFrontend,checkVariable,checkMeal,verify} from './verify-site.mjs'

const projectRef='abcdefghijklmnopqrst'
const origin='https://dinner.github.io'
const address=origin+'/forkcast/'
const repo='dinner/forkcast'
const raw=JSON.stringify({projectRef,origin})
const plan=installation(repo,address,raw)

test('plan preserves the original file and pins both CLI targets',t=>{
  const folder=mkdtempSync(join(tmpdir(),'forkcast-'))
  t.after(()=>rmSync(folder,{recursive:true,force:true}))
  const file=join(folder,'.env.site')
  savePlan(plan,file)
  assert.throws(()=>savePlan(plan,file),{code:'EEXIST'})
  assert.deepEqual(readPlan(file),plan)
  const steps=instructions(plan)
  assert.ok(steps.indexOf('--dry-run')<steps.indexOf('db push --linked\n'))
  assert.ok(steps.includes('functions deploy meal --project-ref '+projectRef))
  assert.ok(steps.includes('variable set FORKCAST_SITE --repo '+repo))
  assert.equal(steps.split(raw).length,3)
  assert.ok(!steps.includes('VISION_KEY'))
})

test('reject unsafe command input, private URLs and target mismatches',()=>{
  for(const name of ['other/forkcast','dinner/app','../app','dinner/app;id','dinner/..'])
    assert.throws(()=>installation(name,address,raw))
  for(const url of [address+'#meal=abc',address+'?k=1',origin+'/',origin+'/../','https://other.github.io/forkcast/'])
    assert.throws(()=>installation(repo,url,raw))
  assert.throws(()=>checkVariable(plan,raw.replace(projectRef,'z'.repeat(20))))
  assert.throws(()=>checkVariable(plan,raw.replace('dinner','other')))
  checkVariable(plan,raw)
})

test('verify the built site without following redirects or loading third-party code',async()=>{
  process.env.FORKCAST_SITE=raw
  const {output}=await build({logLevel:'silent',build:{write:false}})
  const request=async(url,options)=>{
    assert.equal(options.redirect,'error')
    assert.ok(String(url).startsWith(address))
    const file=output.find(f=>f.fileName===(String(url).slice(address.length)||'index.html'))
    return new Response(file.source??file.code)
  }
  await checkFrontend(plan,request)
  await assert.rejects(verify(plan,raw,()=>'',request),/Canceled/)
  await assert.rejects(verify(plan,'',()=>projectRef,()=>assert.fail('Unexpected network request')),/FORKCAST_SITE/)
  await assert.rejects(checkFrontend({...plan,endpoint:'https://other.invalid'},request),/does not match/)
  await assert.rejects(checkFrontend(plan,async()=>new Response('<script src="https://other.invalid/x.js"></script>')),/entry script/)
})

test('lost create response triggers cleanup and confirms deletion',async()=>{
  const actions=[]
  await assert.rejects(checkMeal(plan,async(url,opts)=>{
    assert.equal(url,plan.endpoint)
    assert.equal(opts.redirect,'error')
    const {action}=JSON.parse(opts.body)
    actions.push(action)
    if(action==='create')throw Error('Lost response')
    return Response.json({},{status:action==='close'?200:404,headers:{'Access-Control-Allow-Origin':origin}})
  }),/Lost response/)
  assert.deepEqual(actions,['create','close','get'])
})
