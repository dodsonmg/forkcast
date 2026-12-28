import {defineConfig} from 'vite'
import {disposable, hostedSite} from './supabase/functions/meal/site.mjs'

export default defineConfig(({command, mode}) => {
  const hosted = command === 'build' && mode !== 'disposable'
  const site = hosted ? hostedSite(process.env.FORKCAST_SITE) : disposable
  const photon = hosted ? process.env.FORKCAST_PHOTON || '' :
    process.env.TEST_PHOTON === '1' ? 'http://127.0.0.1:4173/test-photon' : ''
  if (hosted && photon) {
    const url = new URL(photon)
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
      throw Error('FORKCAST_PHOTON requires a public HTTPS endpoint without credentials or query parameters')
  }
  return {
    base: './',
    server: {host:'127.0.0.1', port:4173, strictPort:true},
    define: {
      'import.meta.env.FORKCAST_PHOTON': JSON.stringify(photon),
      'import.meta.env.FORKCAST_ENDPOINT': JSON.stringify(site.endpoint),
      'import.meta.env.FORKCAST_ORIGIN': JSON.stringify(hosted ? site.origin : '')
    }
  }
})
