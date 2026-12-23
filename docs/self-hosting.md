# Run your own Forkcast

This guide is for the person operating a separate installation. The frontend runs on a static HTTPS site, the database and API run in your Supabase project, and optional scans use your OpenAI project. Diners need none of those accounts. Start with manual entry. Scanning is optional and costs money.

## 1. Configure your installation

Use your own repository and a fresh Supabase project. No source edits are needed. Start with Node 22, the GitHub CLI and Supabase CLI. From the repository root, copy [the sample](../.env.example) to the ignored file `.env.site`. Replace both placeholders in the copy.

- **projectRef** is the 20-letter reference in your Supabase project URL. The API address is derived from it.
- **origin** is the lowercase HTTPS origin of your frontend. For `https://your-name.github.io/forkcast/` use `https://your-name.github.io` without the path or a trailing slash.

The following shell commands load only the public installation setting and show the targets. Keep this terminal open for the rest of the setup. If you reopen it, repeat this block.

```sh
unset FORKCAST_SITE
export FORKCAST_SITE="$(node --env-file=.env.site -p 'process.env.FORKCAST_SITE || ""')"
node scripts/site.mjs
```

Stop if either address is wrong. Never add an AI key, database password or service credential to this setting. To use the dashboards instead of the CLI commands below, paste the same JSON object, without the outer shell quotes, into both locations.

- GitHub repository → Settings → Secrets and variables → Actions → **Variables** → `FORKCAST_SITE`.
- Supabase project → Edge Functions → **Secrets** → `FORKCAST_SITE`.

GitHub builds and both hosted smoke workflows read the repository variable. The deployed function checks its own project and allows the specified frontend origin. Missing or malformed settings stop hosted builds and checks before any meal request. A fork has to supply its own settings. Development and disposable tests always use loopback.

Use a dedicated origin if other people can publish JavaScript under your Pages domain. Browser storage is shared across paths on the same origin. CORS limits browser origins but cannot keep an internet-facing API private. Anyone able to reach the API can attempt meal creation under its rate limits. Paid recognition has additional authorization.

## 2. Install the database and API

Use Node 22 and the Supabase CLI version in [the test guide](../TESTING.md). Run the local suite first with Docker and disposable Supabase. Stop the local stack before linking. In the new hosted project, confirm PostgreSQL 17 compatibility, pgcrypto in the extensions schema, pg_cron availability and the Data API for public RPCs. Keep the forkcast_private schema private.

Derive the CLI target from the validated setting. Authenticate when prompted.

```sh
PROJECT_REF=$(node scripts/site.mjs --project-ref)
supabase login
supabase link --project-ref "$PROJECT_REF"
supabase db push --dry-run
```

Confirm the target is the new project. Review the pending files against [supabase/migrations](../supabase/migrations). Stop on unexpected objects or unrelated migrations. For a fresh installation use the repository filenames as supplied. The [upstream deployment ledger](deployments.md) describes a different database.

```sh
supabase db push
supabase migration list
supabase secrets set --project-ref "$PROJECT_REF" "FORKCAST_SITE=$FORKCAST_SITE"
supabase functions deploy meal --project-ref "$PROJECT_REF"
```

Deploy the full [meal function](../supabase/functions/meal). The checked-in [configuration](../supabase/config.toml) sets `verify_jwt = false` for this function because Forkcast uses its own event, participant and device credentials. Keep those checks, rate limits and database permissions intact. Supabase supplies the project URL and service role inside the hosted function. Do not expose them as a credential pair in the frontend. Leave scanning disabled.

## 3. Publish and verify manual entry

From the same terminal, verify the addresses again and build. For GitHub Pages, confirm the repository printed by `gh repo view` is yours before setting the Actions variable.

```sh
node scripts/site.mjs
npm install
npm test
npm run build
gh repo view --json nameWithOwner
gh variable set FORKCAST_SITE --body "$FORKCAST_SITE"
```

Select **GitHub Actions** as the Pages source and run **Test and deploy** manually on main for the first deployment. Subsequent pushes to main require a higher package version. Pages does not deploy Supabase. For another static host, publish only `dist/` at the configured origin. Use a dedicated repository variable even for scheduled health checks. If you change a setting, update both locations and rebuild. Existing installations should preserve their project, origin, access settings and scan secrets.

Use two browser profiles to create and join a synthetic meal, enter an item manually, publish it, claim it and close the meal. Check the browser's network destination without copying request bodies or credentials. The hosted smoke test also creates and cleans up a synthetic meal. Verify its destination before enabling scheduled runs. Check the Supabase cron job list for forkcast-expire-meals and forkcast-expire-limits.

## 4. Optional paid scanning

1. From your own browser, follow [owner bootstrap](../ACCESS.md#bootstrap-and-recovery) in the new project. Confirm **Manage Forkcast** appears after reload. Keep your approval ID separate from invitation links.
2. Review the [scanner](../supabase/functions/meal/scan.ts), [server switch](../supabase/functions/meal/index.ts) and [budget rules](../ACCESS.md#costs-and-provider-configuration). Confirm model availability, current prices and retention terms. The code assumes GPT-4.1 mini dated 2025-04-14 at $0.40 per million input tokens and $1.60 per million output tokens. If these change, keep scanning off until the cost model and reservation tests are updated.
3. Create a restricted OpenAI project key with permission to call the Responses API. Configure provider usage alerts and limits where available. In **Supabase → Edge Functions → Secrets**, store it as `FORKCAST_VISION_KEY`. Only after accepting the costs, set `FORKCAST_SCANS` to the literal approval flag `approved-4.1-mini-040-160`. This flag is not a credential. The benchmark's OPENAI_API_KEY variable is unrelated.
4. Use **Split → More options → Scan access → Check scan access**. This free check verifies permission, not provider connectivity. A second unapproved browser with only a meal link should have no paid scan access.
5. If you want an end-to-end test, send one synthetic receipt with no personal information. This incurs a provider charge. Review the returned items and totals, check dashboard usage, discard the draft and delete the test meal.

To stop new scans, pause them in **Manage Forkcast** or remove the server approval flag. Verify manual entry still works. Revoke lost devices and rotate compromised keys immediately. No provider key is required for planning, manual checks or claiming items.
