import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {disposable, hostedSite, functionOrigin} from '../supabase/functions/meal/site.mjs'

const projectRef = 'abcdefghijklmnopqrst'
const origin = 'https://dinner.github.io'
const site = JSON.stringify({projectRef,origin})
const backend = 'https://' + projectRef + '.supabase.co'

test('one hosted target and exact origin, with no project or origin fallback', () => {
  assert.deepEqual(hostedSite(site), {projectRef, origin, backend, endpoint:backend+'/functions/v1/meal'})
  assert.equal(functionOrigin(backend,site), origin)
  assert.throws(()=>functionOrigin('https://other.supabase.co',site), /does not match/)
  assert.throws(()=>functionOrigin(backend,undefined), /FORKCAST_SITE/)
  for (const raw of [undefined, '', 'null', '{}', 'bad', JSON.stringify({origin}), JSON.stringify({projectRef}),
    JSON.stringify({origin,projectRef,extra:true}), JSON.stringify({origin,projectRef:'../invalid'}),
    ...['*','null','http://example.com','https://user@example.com',origin+'/',origin+'/app',
      origin+'#abc',origin+'?abc','https://*.example.com','https://127.0.0.1','https://YOUR_ACCOUNT.github.io']
      .map(value=>JSON.stringify({projectRef,origin:value}))]) {
    assert.throws(()=>hostedSite(raw), /FORKCAST_SITE/)
  }
})

test('only the local gateway gets the local origin, regardless of configured site',()=>{
  for(const url of ['http://kong:8000','http://localhost:54321','http://127.0.0.1:54321/']){
    assert.equal(functionOrigin(url,site),disposable.origin)
  }
  assert.throws(()=>functionOrigin('http://kong.example.com',site))
})

test('unconfigured fork fails release validation and both hosted smoke entry points before fetch',()=>{
  for(const workflow of ['pages','hosted-health']){
    const yaml=readFileSync('.github/workflows/'+workflow+'.yml','utf8')
    assert.match(yaml,/node tests\/smoke\.mjs --live\s+env:\s+FORKCAST_SITE: \$\{\{ vars\.FORKCAST_SITE \}\}/)
  }
  for(const raw of ['', 'bad']){
    const env={...process.env,FORKCAST_SITE:raw,VITE_MEAL_API:'https://ignored.invalid'}
    for(const args of [['scripts/site.mjs'],['--input-type=module','-e',`
      globalThis.fetch=()=>{process.exit(42)}
      process.argv.push('--live')
      await import('./tests/smoke.mjs')
    `]]){
      const result=spawnSync(process.execPath,args,{env,encoding:'utf8'})
      assert.equal(result.status,1)
      assert.match(result.stderr,/Set FORKCAST_SITE/)
    }
  }
})
