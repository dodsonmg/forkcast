import {hostedSite} from '../supabase/functions/meal/site.mjs'
const site = hostedSite(process.env.FORKCAST_SITE)
if (process.argv[2] === '--project-ref') {
  console.log(site.projectRef)
} else {
  console.log('Frontend origin:', site.origin)
  console.log('Meal API:', site.endpoint)
}
