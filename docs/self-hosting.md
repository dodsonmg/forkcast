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

## Optional restaurant search

Leave the GitHub Actions repository variable `FORKCAST_PHOTON` unset for manual entry. To enable search, set it to the full HTTPS /api endpoint of your own [Photon](https://github.com/komoot/photon) installation and rebuild Pages. This public URL is embedded in the frontend. Never include credentials. Avoid public demo servers. Permit GET from your frontend origin, enforce rate limits at your proxy, constrain response size and disable query logging. The browser limits requests to one per second per mounted form. Hosting and capacity limits remain the operator's responsibility.

Search sends only the entered text and fixed filters when pressed. The server also sees network metadata. Confirm your dataset permits shared storage and attribution under [OpenStreetMap terms](https://www.openstreetmap.org/copyright). Review any additional local terms before enabling. Results use the existing editable 100-character restaurant field. Only saved text is shared. Directions opens Google Maps with this text when tapped. Disabling search in a later build leaves saved text intact.
