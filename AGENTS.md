# Agent instructions

Read SPEC.md before changes. Keep Dates, Places and Split independent. No account, payment or payer tracking. Add tests for behavior changes; update README, ROADMAP and CHANGELOG. Never commit credentials or personal meal data. Do not claim tests passed unless executed.

## Definition of done
Every change must include relevant regression tests, pass unit/build, local database, API and browser CI gates, and update documentation. Never use hosted Supabase for routine tests. Live smoke tests run after production deployment and weekly, or on explicit dispatch after a hosted migration; capped, synthetic and cleaned up. Do not bypass failing tests to deploy. Archive migration SQL in the repository and record hosted migration versions. See TESTING.md.
