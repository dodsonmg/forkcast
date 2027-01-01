# Run your own Forkcast

This guide is for the person operating a separate installation. The frontend runs on a static HTTPS site, the database and API run in your Supabase project, and optional scans use your OpenAI project. Diners need none of those accounts. Start with manual entry. Scanning is optional and costs money.

## 1. Configure your installation

Fork the repository into your account, clone **your fork** and open a terminal in its root. Use Node 22, the GitHub CLI and [Supabase CLI](../TESTING.md#local-setup). The printed commands use a POSIX shell. Review any costs before creating resources.

1. [Create a Supabase project](https://supabase.com/dashboard/new) for this installation. Choose a region and store the database password in your password manager. Find the 20-letter project reference in Project Settings. Never paste a password or key into Forkcast setup.
2. Choose the public site address. The default is the GitHub Pages URL for your repository. For a custom domain, use the final HTTPS address including the path and trailing slash. Use an origin you control. Scripts on other paths of the same origin share browser storage.
3. Run the following commands. Supply your GitHub repository as `OWNER/REPO`, the site URL and the project reference.

```sh
npm install
npm run setup
```

Check the displayed targets, then type `y` to create the ignored `.env.site` file. This only saves public settings locally and prints commands for your installation. **Run the printed commands one step at a time.** Stop on an error. Show the plan again with `npm run setup -- --show`. Existing files are never overwritten.

The [public setting](../.env.example) is the same JSON object in GitHub Actions repository variables and Supabase Edge Function secrets. Only the origin (without the path) goes into that object. The full URL and repository name stay in the local plan. Never put service credentials in the plan or GitHub variables. Development and tests use loopback.

## 2. Install the database and API

Authenticate with GitHub and Supabase using the printed commands. Check the repository and the project before linking. Use a fresh PostgreSQL 17 project with pgcrypto, pg_cron and the Data API enabled for public RPCs. Keep the private schema unexposed. Stop any local test stack first.

Review the database dry run against [the migration directory](../supabase/migrations). Stop on unrelated migrations, unexpected existing tables or a different linked project. The [upstream ledger](deployments.md) describes a separate installation. Do not run the fresh-install sequence against an existing installation.

Apply the migrations, check the migration list, set `FORKCAST_SITE` and deploy the complete [meal function](../supabase/functions/meal). [Function configuration](../supabase/config.toml) uses Forkcast event, participant and device credentials with `verify_jwt = false`. Keep authorization checks and rate limits intact. Leave scanning off. Confirm the scheduled jobs `forkcast-expire-meals` and `forkcast-expire-limits` are present in Supabase.

## 3. Publish and verify manual entry

In the fork, select **Settings → Pages → GitHub Actions** and enable workflows. Use the printed commands to set the repository variable and run **Test and deploy** on main. Pages publishes only the frontend. Wait for all jobs, including the hosted smoke check. Later pushes to main require a version increase.

```sh
npm run verify:site
```

The check reads the plan, the repository variable used by the release and weekly health workflows, and the JavaScript served by the site. It stops on missing access, redirects or a target mismatch. If a URL redirects, use the final site URL. For a GitHub permission error check `gh auth status` and repository variable read access. To change an incorrect plan, move the old file aside and run setup again. Update only the affected settings and rebuild.

Confirm the target by typing its project reference. The check uses two synthetic participant credentials, checks scan access with no image, publishes a $1 tea, claims it, verifies the claim from the other participant, deletes the meal and checks that it is gone. No AI key is needed. If cleanup cannot be confirmed, check service health before retrying. The ordinary meal expiry policy still applies.

Finally, open the published site in two browser profiles. Test the invitation and manual split on a phone. Inspect the network destination without copying request bodies or credentials. Record setup time and any places you needed help.

### Other static hosts and existing installations

For manual configuration copy [the sample](../.env.example) to `.env.site`, edit the project and origin, and supply the JSON as `FORKCAST_SITE` to the hosted function, build and health checks. With the setting exported, run `node scripts/site.mjs` to inspect the addresses and `npm run build` to create `dist/`. Deploy only that folder. The guided verifier requires a GitHub repository and the additional local URL and repository fields generated by setup. Keep existing installation settings and scanning credentials when upgrading.

## 4. Optional paid scanning

1. From your own browser, follow [owner bootstrap](../ACCESS.md#bootstrap-and-recovery) in the new project. Confirm **Manage Forkcast** appears after reload. Keep your approval ID separate from invitation links.
2. Review the [scanner](../supabase/functions/meal/scan.ts), [server switch](../supabase/functions/meal/index.ts) and [budget rules](../ACCESS.md#costs-and-provider-configuration). Confirm model availability, current prices and retention terms. The code assumes GPT-4.1 mini dated 2025-04-14 at $0.40 per million input tokens and $1.60 per million output tokens. If these change, keep scanning off until the cost model and reservation tests are updated.
3. Create a restricted OpenAI project key with permission to call the Responses API. Configure provider usage alerts and limits where available. In **Supabase → Edge Functions → Secrets**, store it as `FORKCAST_VISION_KEY`. Only after accepting the costs, set `FORKCAST_SCANS` to the literal approval flag `approved-4.1-mini-040-160`. This flag is not a credential. The benchmark's OPENAI_API_KEY variable is unrelated.
4. Use **Split → More options → Scan access → Check scan access**. This free check verifies permission, not provider connectivity. A second unapproved browser with only a meal link should have no paid scan access.
5. If you want an end-to-end test, send one synthetic receipt with no personal information. This incurs a provider charge. Review the returned items and totals, check dashboard usage, discard the draft and delete the test meal.

To stop new scans, pause them in **Manage Forkcast** or remove the server approval flag. Verify manual entry still works. Revoke lost devices and rotate compromised keys immediately. No provider key is required for planning, manual checks or claiming items.

## Optional Google Places search

Apply the [lookup migration](../supabase/migrations/20261231234630_google_places.sql) before deploying the updated meal function, then publish the frontend. Leave the key unset for manual entry. Search starts paused.

1. In the [Google Cloud API Library](https://console.cloud.google.com/apis/library), select the intended project and check its **project ID**. Enable **Places API (New)**. If onboarding creates “My New Project”, switch back and verify that the API, billing account link and key all belong to the intended project. Restrict a dedicated server key to that API and store it only in Supabase Edge Function secrets as `FORKCAST_PLACES_KEY`. Keep the key out of Pages and GitHub variables.
2. Review [Google pricing](https://developers.google.com/maps/billing-and-pricing/pricing) and [policies](https://developers.google.com/maps/documentation/places/web-service/policies). Publish applicable terms and a privacy policy. Set billing alerts and lower Google quotas where available.
3. Use an enrolled owner device on Home → Manage Forkcast → Enable restaurant search. Anyone who can open the site can create a meal and use Autocomplete without scan approval. A visitor can exhaust the shared allowance without joining your meal. The server keeps the Google key private. To stop new reservations, pause search in that dashboard. In-flight calls can finish.

### Cost controls

- In **Billing → Budgets & alerts**, create an [alerts-only budget](https://docs.cloud.google.com/billing/docs/how-to/budgets). Select the project, include all services and set a monthly amount such as $1. Choose actual spend thresholds of 50% and 100% and verify the recipients. Alerts can arrive late and never stop requests. If the form requires one eligible service and Places is missing, go back and choose alerts only.
- Under **APIs & Services → Places API (New) → Quotas & System Limits**, look for the project’s daily and per-minute `AutocompletePlacesRequest` rows. If the free trial disables editing or shows a quota-increase warning, leave the defaults and use Forkcast’s controls. There is no need to raise quotas or select an unrelated service.
- To stop new lookups, pause restaurant search in **Manage Forkcast**. Manual entry remains available.

One installation shares 30 requests per rolling minute, 200 per rolling day and 3,000 per rolling 31 days. Each autocomplete request counts, including failures after reservation. The last 3,000 reservation timestamps are retained until pruned on later requests. No photo, details or text search methods are called. These limits cannot cap charges for other uses of the key or billing account. Rotate an exposed key immediately.
