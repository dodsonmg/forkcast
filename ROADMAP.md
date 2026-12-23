# Roadmap

## Next up

Address the remaining small usability fixes from phone testing before starting the self-hosting work.

## Independent deployments for v1.0

Aim for a **15–20 minute setup** for someone familiar with GitHub and Supabase, without editing source code. Each operator should control their own data, hosting and scanning costs. Until this work ships, follow the [current self-hosting guide](docs/self-hosting.md).

### Required for v1.0

- **Configure once.** Provide a sample configuration with placeholders for the Supabase project reference and frontend origin. Derive the API endpoint and use the same settings for the frontend, Edge Function origin checks and hosted smoke tests.
- **Prevent accidental use of the original service.** Remove hardcoded production fallbacks. Missing or invalid settings must stop deployment and hosted checks before any request is sent. Test an unconfigured fork, including its scheduled health workflow.
- **Keep paid scanning optional.** Start with scanning off. Planning, manual checks and claims must work without an AI key. To enable scanning, the operator registers their own owner device, stores a restricted OpenAI key in Supabase and confirms server-enforced spending limits. Use $0.10 per rolling 24 hours and $1 per rolling 31 days as suggested starting limits.

### High priority

- **Guide installation.** Walk the operator through creating and linking a fresh Supabase project, reviewing and applying migrations, deploying the meal function, and publishing GitHub Pages. Show the target project before making changes.
- **Verify installation.** Check that the frontend, API and health checks all target the intended installation. Create a temporary meal, join from another session, publish and claim a manual item, then delete the meal. Check scan permission without sending a photo or incurring a charge.
- **Measure the result.** Have a new operator time a clean installation and record any steps requiring source edits or help. Verify that no requests reached the original Forkcast backend.

## Other checks before v1.0

- **Real dinner.** Have newcomers join, divide a shared dish and find what they owe without coaching. Record where they need help.
- **Mobile accessibility.** Verify the [phone checklist](TESTING.md#phone-acceptance) with VoiceOver and larger text in Safari and the Home Screen app.
- **Recovery.** Test a longer outage, a stale receipt correction and recovery of owner access after losing a phone.
- **Recognition.** Review representative US receipts with difficult quantities, discounts and service charges. Keep manual correction available even when totals match.
- **Operations.** Check scan spending caps, provider key expiry and rotation, and expiry cleanup. Verify release and rollback procedures.

## Possible follow-ups

Defer one-click deployment and support for additional AI providers until the guided installation is reliable. QR enrollment and configurable guest renewal are also candidates for later evaluation. Other deferred ideas and product boundaries are listed in the [specification](SPEC.md#9-explicitly-deferred-enhancements).

See the [changelog](CHANGELOG.md) for shipped work.
