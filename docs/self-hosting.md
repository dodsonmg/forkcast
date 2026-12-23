# Run your own Forkcast

This guide is for the person operating a separate installation. The frontend runs on a static HTTPS site, the database and API run in your Supabase project, and optional scans use your OpenAI project. Diners need none of those accounts. Start with manual entry. Scanning is optional and costs money.

## 1. Choose the deployment addresses

Use your own repository and a fresh Supabase project. Keep GitHub Actions disabled in your copy until you have replaced the hosted addresses. A stock copy targets the original installation, including its scheduled health checks.

For a Pages site at `https://your-name.github.io/forkcast/`, the **origin** is `https://your-name.github.io` without a path or trailing slash. The **API endpoint** is `https://YOUR_PROJECT_REF.supabase.co/functions/v1/meal`. Use the project URL shown in your Supabase dashboard. Keep the endpoint free of query strings and trailing slashes.

Change these three files in your copy before building or publishing anything.

| File | What to change |
| --- | --- |
| [src/device.ts](../src/device.ts) | Replace the fallback URL after `VITE_MEAL_API` with your API endpoint. Keep the environment override for local testing. |
| [meal/index.ts](../supabase/functions/meal/index.ts) | Replace the hosted value of `origin` with your HTTPS origin. Preserve the local test origin. |
| [tests/smoke.mjs](../tests/smoke.mjs) | Replace both live values, `endpoint` and `origin`. Keep the loopback values. Both the Pages and weekly health workflows use this script. |

Setting `VITE_MEAL_API` alone does **not** update the server or smoke tests. The endpoint is public. Never put a provider key, database password or Supabase service credential in Vite, Pages, Git or a client-side environment file.

Use a dedicated origin if other people can publish JavaScript under your Pages domain. Browser storage is shared across paths on the same origin. CORS limits browser origins but cannot keep an internet-facing API private. Anyone able to reach the API can attempt meal creation under its rate limits. Paid recognition has additional authorization.

## 2. Install the database and API

Use Node 22 and the Supabase CLI version in [the test guide](../TESTING.md). Run the local suite first with Docker and disposable Supabase. Stop the local stack before linking. In the new hosted project, confirm PostgreSQL 17 compatibility, pgcrypto in the extensions schema, pg_cron availability and the Data API for public RPCs. Keep the forkcast_private schema private.

From the repository root, replace YOUR_PROJECT_REF and authenticate with the CLI when prompted.

```sh
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push --dry-run
```

Confirm the target is the new project. Review the pending files against [supabase/migrations](../supabase/migrations). Stop on unexpected objects or unrelated migrations. For a fresh installation use the repository filenames as supplied. The [upstream deployment ledger](deployments.md) describes a different database.

```sh
supabase db push
supabase migration list
supabase functions deploy meal --project-ref YOUR_PROJECT_REF
```

Deploy the full [meal function](../supabase/functions/meal). The checked-in [configuration](../supabase/config.toml) sets `verify_jwt = false` for this function because Forkcast uses its own event, participant and device credentials. Keep those checks, rate limits and database permissions intact. Supabase supplies the project URL and service role inside the hosted function. Do not expose them as a credential pair in the frontend. Leave scanning disabled.

## 3. Publish and verify manual entry

Install dependencies and build from the root. Check that no old hosted targets remain in the application, function, smoke script or output. The final command should print no filenames.

```sh
npm install
npm test
npm run build
grep -rEl 'dodsonmg[.]github[.]io|lqjgfnajuihvpnkkviem' src supabase/functions tests/smoke.mjs dist
```

Check that the JavaScript bundle contains your intended endpoint. A local environment override can change it. Publish only the root `dist/` folder to your chosen static host. For GitHub Pages, select **GitHub Actions** as the Pages source, enable Actions after committing the address changes, and run **Test and deploy** manually on main for the first deployment. Subsequent pushes to main require a higher package version. Pages does not deploy Supabase.

Use two browser profiles to create and join a synthetic meal, enter an item manually, publish it, claim it and close the meal. Check the browser's network destination without copying request bodies or credentials. The hosted smoke test also creates and cleans up a synthetic meal. Verify its destination before enabling scheduled runs. Check the Supabase cron job list for forkcast-expire-meals and forkcast-expire-limits.

## 4. Optional paid scanning

1. From your own browser, follow [owner bootstrap](../ACCESS.md#bootstrap-and-recovery) in the new project. Confirm **Manage Forkcast** appears after reload. Keep your approval ID separate from invitation links.
2. Review the [scanner](../supabase/functions/meal/scan.ts), [server switch](../supabase/functions/meal/index.ts) and [budget rules](../ACCESS.md#costs-and-provider-configuration). Confirm model availability, current prices and retention terms. The code assumes GPT-4.1 mini dated 2025-04-14 at $0.40 per million input tokens and $1.60 per million output tokens. If these change, keep scanning off until the cost model and reservation tests are updated.
3. Create a restricted OpenAI project key with permission to call the Responses API. Configure provider usage alerts and limits where available. In **Supabase → Edge Functions → Secrets**, store it as `FORKCAST_VISION_KEY`. Only after accepting the costs, set `FORKCAST_SCANS` to the literal approval flag `approved-4.1-mini-040-160`. This flag is not a credential. The benchmark's OPENAI_API_KEY variable is unrelated.
4. Use **Split → More options → Scan access → Check scan access**. This free check verifies permission, not provider connectivity. A second unapproved browser with only a meal link should have no paid scan access.
5. If you want an end-to-end test, send one synthetic receipt with no personal information. This incurs a provider charge. Review the returned items and totals, check dashboard usage, discard the draft and delete the test meal.

To stop new scans, pause them in **Manage Forkcast** or remove the server approval flag. Verify manual entry still works. Revoke lost devices and rotate compromised keys immediately. No provider key is required for planning, manual checks or claiming items.
