# Agent instructions

Read SPEC.md before changes. Keep Dates, Places and Split independent. No account, payment or payer tracking. Add tests for behavior changes. Update the relevant documentation using the rules below. Never commit credentials or personal meal data. Do not claim tests passed unless executed.

## Definition of done
Every change must include relevant regression tests, pass unit/build, local database, API and browser CI gates, and update documentation. Never use hosted Supabase for routine tests. Live smoke tests run after production deployment and weekly, or on explicit dispatch after a hosted migration; capped, synthetic and cleaned up. Do not bypass failing tests to deploy. Archive migration SQL in the repository and record hosted migration versions in docs/deployments.md. See TESTING.md.

## Documentation ownership

Update the document that owns the changed information. Link to it from other guides when useful. Do not append the same release summary to multiple files.

- README.md introduces the current app and directs readers to guides. Keep version history out of it.
- CHANGELOG.md records shipped changes, newest first. Use one heading per released version. ROADMAP.md holds future priorities and open decisions only.
- SPEC.md defines requirements. ARCHITECTURE.md explains how they are implemented.
- RECEIPTS.md explains review and splitting. ACCESS.md covers scan administration and recovery.
- docs/self-hosting.md covers independent installations. Keep the frontend, function and smoke-test configuration instructions aligned.
- TESTING.md holds repeatable procedures. Put release evidence and hosted migration mappings in docs/deployments.md. Keep benchmark methods and dataset attribution in tests/receipts/README.md.
- Verify relative links and heading anchors before publishing. Keep third-party notices intact. Never present a planned feature or unverified test as complete.

## Release planning

Track individual tasks in [GitHub Issues](https://github.com/dodsonmg/forkcast/issues). Assign selected release work to milestones. At each version change, reconcile ROADMAP.md with release objectives, record verified deployment evidence and close completed or declined issues with a rationale. Keep deferred work open.
