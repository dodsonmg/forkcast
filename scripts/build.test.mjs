import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'vite'

test('unconfigured builds fail and fork bundles use only their own target', async()=>{
  const run=async mode=>{
    const result=await build({mode,logLevel:'silent',build:{write:false}})
    return result.output.filter(file=>file.type==='chunk').map(file=>file.code).join('')
  }
  delete process.env.FORKCAST_SITE
  process.env.VITE_MEAL_API='https://ignored.invalid'
  await assert.rejects(run('production'),/Set FORKCAST_SITE/)
  process.env.FORKCAST_SITE=JSON.stringify({projectRef:'abcdefghijklmnopqrst',origin:'https://dinner.github.io'})
  const hosted=await run('production')
  assert.match(hosted,/https:\/\/abcdefghijklmnopqrst\.supabase\.co\/functions\/v1\/meal/)
  assert.match(hosted,/https:\/\/dinner\.github\.io/)
  assert.doesNotMatch(hosted,/ignored\.invalid|127\.0\.0\.1:54321/)
  const local=await run('disposable')
  assert.match(local,/127\.0\.0\.1:54321\/functions\/v1\/meal/)
  assert.doesNotMatch(local,/supabase\.co|dinner\.github\.io|ignored\.invalid/)
})
