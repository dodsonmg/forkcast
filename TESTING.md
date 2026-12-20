# Testing Forkcast

Routine CI must use disposable local Supabase; no linked project or production credentials. SQL migrations are exact copies of applied hosted migrations. Browser tests use isolated storage contexts and the actual local Edge Function, not mocked responses.

## Local setup
Install Docker, Supabase CLI, Node 22, and PostgreSQL client. Run npm install; supabase start; create a temporary env file containing `FORKCAST_TEST_ORIGIN=http://127.0.0.1:4173` and run `supabase functions serve meal --no-verify-jwt --env-file /path/to/test.env` (in a separate terminal). Run psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f tests/database.sql; node tests/smoke.mjs; npx playwright install chromium; npm run test:e2e. Run supabase stop afterward. Local database password is the standard disposable CLI default.

The CLI version is currently resolved from the setup action's latest release; pin it after the first successful CI run. CI executes unit, build, database, API and six-user browser tests before Pages deployment. SQL assertions roll back. Browser test records disappear with the disposable stack even on failure. No hosted tests are run on normal pushes. Explicit opt-in: node tests/smoke.mjs --live (one synthetic meal, maximum 12 calls, cleanup in finally; if network fails after create, expiry is fallback). Never run against actual meals. No traces/screenshots containing tokens are uploaded.

Manual: iPhone Safari and Home Screen, iMessage invitation, real-world accessibility. Add security and regression tests for every new shared mutation. Current gaps: true simultaneous updates, recovery after a lost create response, real scheduled cron execution, browser WebKit, financial/OCR tests. Global rate cap is not comprehensive abuse protection.
