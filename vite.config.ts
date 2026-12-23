import {defineConfig} from 'vite'
import {disposable, hostedSite} from './supabase/functions/meal/site.mjs'

export default defineConfig(({command, mode}) => {
  const hosted = command === 'build' && mode !== 'disposable'
  const site = hosted ? hostedSite(process.env.FORKCAST_SITE) : disposable
  return {
    base: './',
    server: {host:'127.0.0.1', port:4173, strictPort:true},
    define: {
      'import.meta.env.FORKCAST_ENDPOINT': JSON.stringify(site.endpoint),
      'import.meta.env.FORKCAST_ORIGIN': JSON.stringify(hosted ? site.origin : '')
    }
  }
})
