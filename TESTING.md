# Testing Forkcast

Routine CI must use disposable local Supabase; no linked project or production credentials. Migrations through 20261221025604 are applied on production. Browser tests use isolated storage contexts and the actual local Edge Function, not mocked responses.

## Local setup
Install Docker, Supabase CLI, Node 22, and PostgreSQL client. Run `npm install`, `npm test`, `npm run build` and `supabase start`. The CLI starts the Edge runtime automatically. Run psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f tests/database.sql; npm run test:api; npx playwright install chromium; npm run test:e2e. Run supabase stop afterward. Local database password is the standard disposable CLI default.

CI pins Supabase CLI 3.7.0 to avoid rate limits resolving the latest release. CI executes unit, build, database, API and six-user browser tests before Pages deployment. SQL assertions roll back. Browser test records disappear with the disposable stack even on failure. Development pushes and pull requests never run hosted tests. Main deployments run a bounded post-deployment smoke test; weekly and manual checks run separately. After each hosted migration, dispatch the live health workflow with the migration version (until a managed migration pipeline exists). CLI opt-in: node tests/smoke.mjs --live (one synthetic meal, maximum 12 calls, cleanup in finally; if network fails after create, expiry is fallback). Never run against actual meals. No traces/screenshots containing tokens are uploaded.

Manual: iPhone Safari and Home Screen, iMessage invitation, real-world accessibility. Add security and regression tests for every new shared mutation. Current gaps: real scheduled cron execution, browser WebKit, financial/OCR tests. Global rate cap is not comprehensive abuse protection.

## v0.2 acceptance results — 2026-12-20
User reported PASS for all eight manual checks: create, share, join, participant identities, edit shared details, close/reopen app, reopen invitation without duplicate identity, and delete. Hosted smoke test passed 11 requests (Actions run 50687082720). v0.2.1 passed the full local suite (#39), then main deployment and automatic hosted smoke (#40). Feature branch CI passed in #41.

## v0.3 acceptance on disposable Supabase
After local setup, keep Supabase running and start the app with
`VITE_MEAL_API=http://127.0.0.1:54321/functions/v1/meal npm run dev -- --host 127.0.0.1 --port 4173 --strictPort`.
Open http://127.0.0.1:4173 in two independent browser profiles. Keep invitation URLs private.

1. Create a synthetic meal, set a restaurant and a manual date without a poll. Join from the other profile.
2. Suggest one date each, refresh both and try a duplicate. Check weekday labels and two cards.
3. Vote Yes on opposite days. Refresh and check both lead. Add Maybe to break the tie and expand the names. Change Maybe to No and verify the tie returns.
4. Go offline and change a vote. Verify the warning and last acknowledged selection. Reconnect, retry and reload. Reopen the meal to verify persistence.
5. Confirm the less popular date. Refresh the other profile and verify Overview, restaurant and the existing Split placeholder. Close the meal and check the other profile loses access. Stop the disposable stack.

## v0.3 release record
Feature run [#44](https://github.com/dodsonmg/forkcast/actions/runs/50694125349) passed all layers. Supabase assigned the tested shared_dates SQL version 20261220232550. The migration filename now matches the hosted ledger. The meal function is version 2 with custom capability checks. [Hosted health](https://github.com/dodsonmg/forkcast/actions/runs/50694601887) passed after migration. A separate synthetic seven-request poll check verified creation, joining, proposing, voting, reading back the other participant's choice, confirmation and deletion.

Pages publishes only the frontend after main passes CI. Check automatic smoke and the live version after promotion. For rollback, revert the frontend first, then restore the earlier function if needed. Preserve the additive tables and repair database issues with forward migrations.

## v0.4 Places checks
Use the same disposable setup as v0.3. The six-session test continues through Places with independent ballots, transfers, exhaustion, ties, removal, confirmation, offline retry and reload. API tests include duplicate, forged, foreign, stale and simultaneous ballots. SQL checks enforce isolation and cleanup.

On two phones try a suggestion from each device, opposite first choices, moving a second choice up and unranking it. Refresh both and compare Results. Confirm a nonleader, unconfirm and manually enter a restaurant. Remove one suggestion and verify other choices and Dates are unchanged. Check long names, tap targets and readability in Safari.

Production migration 20261221021327 (places) and meal function v3 use the SQL and API tested in [run #51](https://github.com/dodsonmg/forkcast/actions/runs/50710876621). A ten-request hosted test confirmed two participants could suggest, rank, retrieve, confirm and remove options. The synthetic meal was closed.
The [post-migration health check](https://github.com/dodsonmg/forkcast/actions/runs/50712812337) passed.

For iOS acceptance, copy a link from Messages and paste it into Join a meal in the standalone Home Screen app. Join, relaunch and paste again. Verify the participant count stays unchanged. Test a malformed link and Cancel.

## Shared stages
Across two sessions, add options, start voting and try a stale suggestion. Refresh to see the new stage. Verify that viewing Results leaves the other session voting. Confirm a nonleader and check the read-only summary and collapsed results. Reopen voting and suggestions and check votes persist. Repeat for Places while Dates is in another stage. Confirm directly with no options and reopen suggestions.

Production migration 20261221025604 (poll_stages) and meal function v4 passed [hosted health](https://github.com/dodsonmg/forkcast/actions/runs/50717663787). A separate 12-request synthetic check verified independent stages, voting, confirmation, reopening, ballot retention and deletion.

## Receipt recognition
The [receipt test folder](tests/receipts/README.md) contains the review dashboard, fixture attribution, recognition-only metrics and rerun instructions. CI checks lost text matches separately from the app tests. Human representativeness review remains pending.

### Receipt checks on the development branch
Keep scan secrets unset. The browser test exercises real disabled scan preflight without transmitting an image, verifies the trimmed canvas JPEG, then replays one frozen extraction in the browser. All meal publication, conflict, isolation and deletion requests use disposable Supabase. The replay does not exercise a live authorized provider. Also test mobile image selection, trim controls, missing quantities, tax-inclusive pricing and a stale correction from a second tab before release. Never use private photos in CI.

Production v0.5.0 uses migrations 20261221230758 (receipts) and 20261221230804 (scan_limits) with meal function v6. Check the participant ID under Split → Scan access before granting scans.

### v0.5.4
Run `node --test scripts/release-version.test.mjs` and `node scripts/release-version.mjs "$(git rev-parse origin/main)"` on the release candidate before promotion. Bump package.json once per production push. Both app headers read it. A rerun of the same workflow uses its original comparison base.

SQL checks cover device grants across two meals, public ID replay, concurrent reservations, expiry, quota, ownership and cleanup. Playwright exercises cancellation, confirmation and visibility on another phone. On real devices verify storage isolation, revocation and access in a second meal. The operator can check the active forkcast-expire-meals job and latest success in cron.job and cron.job_run_details. Compare expires_at with the last run before investigating leftovers. Never infer abandonment solely from inactivity.

Production v0.5.4 uses device_scans migration 20261222020331 and meal Edge Function v10. [Production run 50950393344](https://github.com/dodsonmg/forkcast/actions/runs/50950393344) passed build, deployment and hosted smoke. The archived migration filename matches the hosted timestamp.

### v0.6 acceptance
With two browsers, publish three $12 pizzas, $3 tax and a 20% extra tip. Claim two on one phone, and claim one on the other. Verify $30.80 and $15.40 and automatic reconciliation within the refresh interval. Release one, close the tab and rejoin. Verify saved quantities and provisional status. Race the last unit. Only one claim may succeed. Check corrections and replacement with claims present. Verify that a $100 even split among three produces one $33.34 and two $33.33 amounts.

### Six-diner regression
Run the claims Playwright suite against disposable Supabase. Six isolated mobile contexts each claim an entrée and one of six identical teas. They exchange items and reverse the transfers in parallel. Verify each breakdown opens with the same total as the sticky summary. Collapse one, refresh and verify it stays collapsed.

After the soup coupon, individual totals before check-wide charges are $10, $15, $20, $25, $30 and $35. A $13.50 discount leaves $121.50. Tax of $9.73, service of $4.86 and included gratuity of $21.87 bring the printed total to $157.96. The publisher adds $2.43. The independent expected totals are $11.88, $17.82, $23.76, $29.70, $35.64 and $41.59, including the spare tax cent in the last amount. Every group view must show the same amounts. No scan or paid provider is involved.

Production v0.6.0 uses receipt_claims migration 20261222030907 and meal Edge Function v11. [Release verification](https://github.com/dodsonmg/forkcast/actions/runs/51039916717) passed build, Pages and hosted smoke. A separate nine-request synthetic test verified publication, two participant claims, rejection of excess quantity, tip persistence, deletion and loss of access after deletion.

Production v0.6.1 (f9a2a97) uses meal v12 with the existing claims schema. [Production CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51149433570) passed. Live CSS and JavaScript matched the build byte for byte. Half-glass extraction used synthetic regression data. The user reported that v0.6.1 regression testing passed. Publisher controls worked but were hard to find under View full receipt.

## v0.6.2 sharing
Run the item_shares migration before deploying the meal function and frontend. Refresh all participating devices before using shares. Older versions cannot display fractional claims. No paid scan needed. At 320px split two pizzas into two and three shares, leave one whole, cancel and retry. Verify zero initial claims, release before undo, and confirm a concurrent claim blocks a conflicting batch. API and browser regressions exercise these cases.

Production v0.6.2 (0a088be) uses item_shares migration 20261222213804 and meal v13. [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51176517248) passed. Live assets matched the build. A ten-request synthetic test verified two splits, no automatic claims, two diners claiming, rejection of undo with active claims, persistence and confirmed cleanup.

Production v0.6.3 (a359caa) passed [CI, Pages deployment and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51184852127). The live JS and CSS matched the tested build. Mobile Chromium covered first-tap replacement and second-tap cursor placement. Physical iPhone verification remains open.

Production v0.6.4 (24f3564) passed [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51190338001). Both live assets matched the build.

## v0.7.0
Exercise Help from Home. Close and reopen it, then follow an invitation directly. Try dragging a ranked name and moving it back with arrows. In a second session check suggestions, stage changes and confirmations after ten seconds without refreshing. Verify a pending Overview edit stays intact and stale saves are rejected.

Production v0.7.0 (fd577a1) passed [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51192817873). Live JavaScript, CSS and guide artwork matched the tested build. Physical device acceptance remains open.

Production v0.7.1 (5d00f97) passed [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51202683256). The live JavaScript, CSS and both guide images matched the tested build.

Production v0.7.2 (56ff5b4) passed [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51210435386). Live scripts, styles and guide images matched the tested build.

For v0.7.3 compare Scan access in Safari and the Home Screen app using the same meal. No photo is needed. Access may differ by browser. CI exercises the disabled local endpoint and simulated permission responses.

v0.8 fixture tests require psql and disposable local Supabase only. tests/access.mjs races two redemptions. tests/browser/access.spec.ts creates isolated owner and guest browser credentials on loopback and cleans them up. See ACCESS.md for manual checks.

## v0.8.0 production

Released 5a0b57b on December 23, 2026. Hosted migration versions 20261223025112 (scan_management, repository 20261223020000) and 20261223025307 (scan_invites, repository 20261223020100) were applied once. Match by name before future migration work. Do not reapply under repository timestamps. The meal function v14 matched all five source files. [Backend health](https://github.com/dodsonmg/forkcast/actions/runs/51232394891) and [CI, Pages and live smoke](https://github.com/dodsonmg/forkcast/actions/runs/51232480989) passed. The hosted JavaScript, CSS and both guide images matched the build. One owner browser was enrolled. An unapproved browser received 403. The user reported all eight manual checks passed, covering dashboard access, owner identity, spending, pause and resume, guest enrollment, link reuse prevention, revocation and owner scanning.

## v0.9 readiness

The browser recovery test drops successful local create and join responses and verifies readback, keyboard focus and participant continuity after reload. The API test races 12 diners for 11 servings and checks release and reassignment. Unit tests distinguish scan and meal invitations and reject credentials in pasted URLs.

Before v1.0 verify Safari and Home Screen navigation with VoiceOver and large text, a long check with a real group, and recovery from a prolonged outage. Verify scan limits and rotation plans separately. A closed tab during an unresolved request can still lose the pending identity.

Production v0.9.0 (a252b3e) passed [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51238568860). Live JavaScript, CSS and both guide images matched the tested build. No backend changes. Physical-device acceptance pending.
