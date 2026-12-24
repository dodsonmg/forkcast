import assert from 'node:assert/strict'
import {disposable} from '../supabase/functions/meal/site.mjs'
import {checkMeal} from '../scripts/verify-site.mjs'

// Never use a saved plan or deployment variables for this integration test.
assert.equal(await checkMeal(disposable),'disabled')
console.log('Disposable installation verification passed')
