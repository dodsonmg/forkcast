// Shared by the Edge Function, Vite and both smoke workflows. No credentials.
export const disposable = Object.freeze({
  origin: 'http://127.0.0.1:4173',
  endpoint: 'http://127.0.0.1:54321/functions/v1/meal'
})

export function hostedSite(raw) {
  const invalid = () => {
    throw new Error('Set FORKCAST_SITE to a JSON object with a 20-letter projectRef and an HTTPS origin. See docs/self-hosting.md.')
  }
  let config
  try { config = JSON.parse(raw) } catch { return invalid() }
  if (!config || Object.keys(config).length !== 2) return invalid()
  const {projectRef, origin} = config
  if (typeof projectRef !== 'string' || !/^[a-z]{20}$/.test(projectRef) ||
      typeof origin !== 'string' || !origin.startsWith('https://')) return invalid()
  let url
  try { url = new URL(origin) } catch { return invalid() }
  // Require canonical HTTPS, no userinfo, paths, trailing slash, query or fragment.
  const labels = url.hostname.split('.')
  if (url.origin !== origin || labels.length < 2 || url.hostname.length > 253 ||
      labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
      /^(localhost|local|invalid|example|test|\d+)$/.test(labels.at(-1))) return invalid()
  const backend = 'https://' + projectRef + '.supabase.co'
  return {projectRef, origin, backend, endpoint: backend + '/functions/v1/meal'}
}

export function functionOrigin(url, raw) {
  if (/^http:\/\/(kong|localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(url)) return disposable.origin
  const site = hostedSite(raw)
  if (url !== site.backend && url !== site.backend + '/') {
    throw new Error('FORKCAST_SITE does not match this Supabase project.')
  }
  return site.origin
}
