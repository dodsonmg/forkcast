# Testing Forkcast

## Local setup

Use Node 22, Docker, Supabase CLI 3.7.0 and the PostgreSQL client. From the repository root, leave scan secrets unset. Start a disposable stack only. The CLI starts the Edge runtime automatically.

```sh
npm install
node --test scripts/*.test.mjs
npm test
npm run build:local
supabase start
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -v ON_ERROR_STOP=1 -f tests/database.sql
npm run test:api
npx playwright install --with-deps chromium
npm run test:e2e
```

The setup tests verify saved plans, target matching, cancellation, a built frontend and cleanup after a lost response. The API suite runs the installation check against disposable Supabase. The interactive `npm run verify:site` is only for a deliberate [hosted installation check](docs/self-hosting.md#3-publish-and-verify-manual-entry).

Also run the [offline receipt suite](tests/receipts/README.md) in its own directory. The SQL assertions roll back. API and browser tests use isolated fixtures and local Supabase, including the real Edge Function. The access and budget fixtures use psql on loopback. Browser tests simulate specific failures and replay one frozen recognition response. Never connect these tests to a linked project. When finished, use `supabase stop --no-backup` only on the disposable stack.

## Run the app locally

Development uses loopback even when hosted settings are present. Start the disposable stack first. Stop the local frontend before running Playwright, which starts its own server on port 4173.

```sh
npm run dev
```

Open http://127.0.0.1:4173 in two independent browser profiles. Keep invitation URLs private.

## Phone acceptance

- On the same browser, refresh the app and check the version against package.json, existing meals and any owner access. The local example launcher should be gone. Do not clear site data.
- Start directly in Split. Verify the invitation buttons start collapsed and open with the share icon. Close them again. Have a second phone join. After the next refresh, use the share icon to copy the invitation again without losing a draft.
- Check that a new Overview leads with TBD for both Where and When and zero people. Join from a second browser and select Yes, tap plus twice and save for three. Check that minus stops at one. Open Edit meal details, change the name and hide and reopen the editor to verify the draft survives. Verify Overview shows three coming and the first name still has no reply. Use Change RSVP to switch to No and verify zero after refreshing.
- Check Help on Home and the question mark on Split. Confirm there is no general banner on meal screens.
- Claim two of three $12 pizzas on one device and one on the other, with $3 tax and 20% tip. Compare $30.80 and $15.40 in the sticky summaries and expanded breakdowns. Collapse one breakdown, refresh, then release and reclaim an item without leaving the screen. Group totals should reconcile to $46.20.
- Check large text and VoiceOver, then try a real meal with someone new. Record any point that needs explanation.

## Recovery and access control

The access suite checks ownership, concurrent redemption, single use, history retention, label changes, and Home redemption without a meal. For manual verification, rename a pending link, accept it in another browser on Home, then refresh the owner dashboard. Check the acceptance time, rename the device and verify the original label and credits. Revoke the test device and confirm the accepted entry remains.

The browser recovery test drops successful local create and join responses and verifies readback, keyboard focus and participant continuity after reload. The API test races 12 diners for 11 servings and checks release and reassignment. Unit tests distinguish scan and meal invitations and reject credentials in pasted URLs.

Device access tests require psql and disposable local Supabase only. tests/access.mjs checks both 24-hour invitation deadlines, concurrent redemption, cancellation and expiry. tests/browser/access.spec.ts creates isolated owner and guest browser credentials on loopback and cleans them up. See ACCESS.md for manual checks.

SQL checks cover device grants across two meals, public ID replay, concurrent reservations, expiry, quota, ownership and cleanup. Playwright exercises cancellation, confirmation and visibility on another phone. On real devices verify storage isolation, revocation and access in a second meal. The operator can check the active forkcast-expire-meals job and latest success in cron.job and cron.job_run_details. Compare expires_at with the last run before investigating leftovers. Never infer abandonment solely from inactivity.

## Polls and invitations

1. Create a synthetic meal, set a restaurant and a manual date without a poll. Join from the other profile.
2. Reopen suggestions on Dates after the manual confirmation. Suggest one date each, wait for both to sync and try a duplicate. Check weekday labels and two cards.
3. Start voting, then vote Yes on opposite days. Wait for sync and check both lead. Add Maybe to break the tie and expand the names. Change Maybe to No and verify the tie returns.
4. Go offline and change a vote. Verify the warning and last acknowledged selection. Reconnect, retry and reload. Reopen the meal to verify persistence.
5. Confirm the less popular date. Return to the other profile and verify Overview, restaurant and the Split screen. Close the meal and check the other profile loses access. Stop the disposable stack when finished.

On two phones try a suggestion from each device, opposite first choices, moving a second choice up and unranking it. Wait for both to sync and compare Results. Confirm a nonleader, unconfirm and manually enter a restaurant. Remove one suggestion and verify other choices and Dates are unchanged. Check long names, tap targets and readability in Safari.

For iOS acceptance, copy a link from Messages and paste it into Join a meal in the standalone Home Screen app. Join, relaunch and paste again. Verify the participant count stays unchanged. Test a malformed link and Cancel.

Across two sessions, add options, start voting and try a stale suggestion. Check the new stage appears automatically. Verify that viewing Results leaves the other session voting. Confirm a nonleader and check the read-only summary and collapsed results. Reopen voting and suggestions and check votes persist. Repeat for Places while Dates is in another stage. Confirm directly with no options and reopen suggestions.

Exercise Help from Home. Close and reopen it, then follow an invitation directly. Try dragging a ranked name and moving it back with arrows. In a second session check suggestions, stage changes and confirmations after ten seconds without refreshing. Verify a pending Overview edit stays intact and stale saves are rejected.

## Receipt recognition

The [receipt test folder](tests/receipts/README.md) contains the review dashboard, fixture attribution, recognition-only metrics and rerun instructions. CI checks lost text matches separately from the app tests. Human representativeness review remains pending.

Keep scan secrets unset. The browser test exercises real disabled scan preflight without transmitting an image, verifies the trimmed canvas JPEG, then replays one frozen extraction in the browser. All meal publication, conflict, isolation and deletion requests use disposable Supabase. The replay does not exercise a live authorized provider. Also test mobile image selection, trim controls, missing quantities, tax-inclusive pricing and a stale correction from a second tab before release. Never use private photos in CI.

## Claiming and sharing

With two browsers, publish three $12 pizzas, $3 tax and a 20% extra tip. Claim two on one phone, and claim one on the other. Verify $30.80 and $15.40 and automatic reconciliation within the refresh interval. Release one, close the tab and rejoin. Verify saved quantities and provisional status. Race the last unit. Only one claim may succeed. Check corrections and replacement with claims present. Confirm the whole-check calculator is absent on Home, before publication and under More options.

No paid scan needed. At 320px split two pizzas into two and three shares, leave one whole, cancel and retry. Verify zero initial claims, release before undo, and confirm a concurrent claim blocks a conflicting batch. API and browser regressions exercise these cases.

### Six-diner regression

Run the claims Playwright suite against disposable Supabase. Six isolated mobile contexts each claim an entrée and one of six identical teas. They exchange items and reverse the transfers in parallel. Verify each breakdown opens with the same total as the sticky summary. Collapse one, refresh and verify it stays collapsed.

After the soup coupon, individual totals before check-wide charges are $10, $15, $20, $25, $30 and $35. A $13.50 discount leaves $121.50. Tax of $9.73, service of $4.86 and included gratuity of $21.87 bring the printed total to $157.96. The publisher adds $2.43. The independent expected totals are $11.88, $17.82, $23.76, $29.70, $35.64 and $41.59, including the spare tax cent in the last amount. Every group view must show the same amounts. No scan or paid provider is involved.

## Release checks

Run `node --test scripts/release-version.test.mjs` and `node scripts/release-version.mjs "$(git rev-parse origin/main)"` on the release candidate before promotion. Bump package.json once per production push. The app header reads it. A rerun of the same workflow uses its original comparison base.

Feature pushes under `feature/**` and pull requests run [CI](.github/workflows/pages.yml). Run `node --test scripts/docs-only.test.mjs` to check routing. A main push changing only guides listed in [the classifier](scripts/docs-only.mjs) runs local CI without publishing. Every other main push must increase the package version. Check both sides of renames with `node scripts/docs-only.mjs BASE_SHA` (full SHA). Confirm ancestry and the tested SHA. Use GitHub Actions as the Pages source. Release pushes and manual dispatches on main publish after successful tests. Production Pages deployment automatically runs the bounded hosted smoke with synthetic data and cleanup. [Hosted health](.github/workflows/hosted-health.yml) also runs weekly and can be dispatched with the migration version after backend changes.

Before upgrading a hosted installation, set [FORKCAST_SITE](docs/self-hosting.md#1-configure-your-installation) in GitHub and Supabase. Verify the printed addresses with `node scripts/site.mjs` and run `npm run build` with that setting exported. Never publish the disposable build. Pages deploys only the frontend. For backend changes, check migration history, deploy compatible database changes and the meal function first, then verify hosted health. Never assume local timestamps exactly match the hosted ledger. Check the [v0.8 mapping](docs/deployments.md#v080-production). Verify the live app version and assets after Pages succeeds.

If a frontend rollback is needed, restore the last known good code under a new patch version. Preserve additive tables. Prefer forward database repairs. Pause scans before a backend rollback. Consult [deployment records](docs/deployments.md) for release evidence.

## Restaurant lookup

Keep FORKCAST_PLACES_KEY unset on disposable Supabase. The API suite checks default pause, owner controls, shared IDs, missing-key rejection and races at each time limit. Vitest mocks the Google endpoint. Playwright substitutes sample predictions and a quota error while saving to the local meal API. At 320px verify directions appear below the name on a single line. Turn Google Maps suggestions off before typing and verify no lookup is sent. Check that a linked location is marked as already suggested. Verify the map link survives reload and the returned street address stays out of local storage. Live provider quality and billing require a separate operator check.

## Meal QR and branch labels

The browser suite decodes the canvas from Overview and Split and compares both with the invitation URL. A second browser joins by the decoded link. On devices, try the camera at normal phone brightness and confirm the dialog hides on backgrounding. Verify that a private draft survives sharing.

Use two mock results with the same name and different IDs. Label each branch, reorder the ballot and confirm the winner. Check the selected Google Maps destination, the absence of prediction addresses in storage and the number of search requests.
