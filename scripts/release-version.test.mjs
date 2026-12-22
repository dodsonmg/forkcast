import test from 'node:test'
import assert from 'node:assert/strict'
import {increased} from './release-version.mjs'
test('require a stable version higher than the previous release',()=>{
 for(const version of ['0.5.10','0.6.0','1.0.0'])assert.ok(increased('0.5.9',version))
 for(const version of ['0.5.9','0.5.8','0.4.99'])assert.equal(increased('0.5.9',version),false)
 for(const version of ['0.5','0.5.10-dev','0.05.10'])assert.throws(()=>increased('0.5.9',version))
})
