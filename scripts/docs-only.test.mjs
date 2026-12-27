import test from 'node:test'
import assert from 'node:assert/strict'
import { docsOnly } from './docs-only.mjs'

test('roadmap and deployment notes can ship without Pages', () => {
  assert.equal(docsOnly('ROADMAP.md\0docs/deployments.md\0'), true)
})

test('unknown, mixed, renamed and ambiguous paths retain release checks', () => {
  for (const path of ['src/main.ts', 'public/help.md', 'package.json', '.github/workflows/pages.yml',
    'supabase/config.toml', 'docs/setup.js', 'README.md\nSPEC.md', 'vite.config.ts']) {
    assert.equal(docsOnly('ROADMAP.md\0' + path + '\0'), false, path)
  }
  assert.equal(docsOnly(''), false)
  assert.equal(docsOnly('README.md'), false)
})
