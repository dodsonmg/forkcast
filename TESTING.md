# Testing Forkcast

Routine CI must use disposable local Supabase; no linked project or production credentials. Only migrations through 20261220221315 are applied on production. Browser tests use isolated storage contexts and the actual local Edge Function, not mocked responses.

## Local setup
Install Docker, Supabase CLI, Node 22, and PostgreSQL client. Run `npm install`, `npm test`, `npm run build` and `supabase start`. The CLI starts the Edge runtime automatically. Run psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f tests/database.sql; node tests/smoke.mjs; npx playwright install chromium; npm run test:e2e. Run supabase stop afterward. Local database password is the standard disposable CLI default.

The CLI version is currently resolved from the setup action's latest release; record the tested version before pinning. CI executes unit, build, database, API and six-user browser tests before Pages deployment. SQL assertions roll back. Browser test records disappear with the disposable stack even on failure. Development pushes and pull requests never run hosted tests. Main deployments run a bounded post-deployment smoke test; weekly and manual checks run separately. After each hosted migration, dispatch the live health workflow with the migration version (until a managed migration pipeline exists). CLI opt-in: node tests/smoke.mjs --live (one synthetic meal, maximum 12 calls, cleanup in finally; if network fails after create, expiry is fallback). Never run against actual meals. No traces/screenshots containing tokens are uploaded.

Manual: iPhone Safari and Home Screen, iMessage invitation, real-world accessibility. Add security and regression tests for every new shared mutation. Current gaps: true simultaneous updates, recovery after a lost create response, real scheduled cron execution, browser WebKit, financial/OCR tests. Global rate cap is not comprehensive abuse protection.

## v0.2 acceptance results — 2026-12-20
User reported PASS for all eight manual checks: create, share, join, participant identities, edit shared details, close/reopen app, reopen invitation without duplicate identity, and delete. Hosted smoke test passed 11 requests (Actions run 50687082720). v0.2.1 passed the full local suite (#39), then main deployment and automatic hosted smoke (#40). Feature branch CI passed in #41.
