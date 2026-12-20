# Testing Forkcast

Routine CI must use disposable local Supabase; no linked project or production credentials. Only migrations through 20261220221315 are applied on production. Browser tests use isolated storage contexts and the actual local Edge Function, not mocked responses.

## Local setup
Install Docker, Supabase CLI, Node 22, and PostgreSQL client. Run `npm install`, `npm test`, `npm run build` and `supabase start`. The CLI starts the Edge runtime automatically. Run psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f tests/database.sql; npm run test:api; npx playwright install chromium; npm run test:e2e. Run supabase stop afterward. Local database password is the standard disposable CLI default.

The CLI version is currently resolved from the setup action's latest release; record the tested version before pinning. CI executes unit, build, database, API and six-user browser tests before Pages deployment. SQL assertions roll back. Browser test records disappear with the disposable stack even on failure. Development pushes and pull requests never run hosted tests. Main deployments run a bounded post-deployment smoke test; weekly and manual checks run separately. After each hosted migration, dispatch the live health workflow with the migration version (until a managed migration pipeline exists). CLI opt-in: node tests/smoke.mjs --live (one synthetic meal, maximum 12 calls, cleanup in finally; if network fails after create, expiry is fallback). Never run against actual meals. No traces/screenshots containing tokens are uploaded.

Manual: iPhone Safari and Home Screen, iMessage invitation, real-world accessibility. Add security and regression tests for every new shared mutation. Current gaps: recovery after a lost create response, real scheduled cron execution, browser WebKit, financial/OCR tests. Global rate cap is not comprehensive abuse protection.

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

## Release sequence after explicit authorization
1. Fetch origin, verify `git merge-base --is-ancestor origin/main HEAD` on the accepted SHA and check the complete feature run. Reconcile any divergence and retest before promotion.
2. Check the linked project and migration history through 20261220221315. Review `supabase db push --dry-run` and apply only 20261221000000_shared_dates.sql with `supabase db push` if it is the sole pending migration. Record the hosted version. Existing actions and response fields remain compatible with v0.2.1.
3. Deploy `supabase functions deploy meal --no-verify-jwt` to that same verified project. The function uses event and participant credentials. Dispatch Hosted Supabase health from main with the migration version. Verify a synthetic proposal and vote through the new function and close the meal in a finally block. Stop promotion on any failure.
4. Fast-forward main only to the approved tested SHA. Pages CI tests and publishes the frontend only. Verify deployment and automatic hosted smoke, then verify the new poll in two profiles and close the synthetic meal. Record run links and update release status. The standard bounded smoke covers lifecycle only.
5. If necessary, restore the prior frontend via a reviewed revert on main, then restore the earlier Edge Function. Keep the additive schema and ballots intact. Repair database issues with a reviewed forward migration. Never drop live ballots as part of rollback.
