import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const guides = new Set([
  'ACCESS.md', 'AGENTS.md', 'ARCHITECTURE.md', 'CHANGELOG.md', 'README.md',
  'RECEIPTS.md', 'ROADMAP.md', 'SPEC.md', 'TESTING.md', 'docs/deployments.md',
  'docs/self-hosting.md', 'tests/receipts/README.md'
])

export function docsOnly(diff) {
  const paths = diff.split('\0')
  return paths.pop() === '' && paths.length > 0 && paths.every(path => guides.has(path))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const base = process.argv[2]
  if (!/^[a-f0-9]{40}$/.test(base)) throw new Error('Invalid push base')
  const diff = execFileSync('git', ['diff', '--no-renames', '--name-only', '-z', base, 'HEAD'], { encoding: 'utf8' })
  console.log('docs=' + docsOnly(diff))
}
