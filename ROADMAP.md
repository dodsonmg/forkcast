# Roadmap

## Next up

### Field testing

Guide a new operator through installation and verify the result on a fresh project. Continue collecting phone feedback in parallel.

## Independent deployments for v1.0

Aim for a **15–20 minute setup** for someone familiar with GitHub and Supabase, without editing source code. Each operator should control their own data, hosting and scanning costs. Start from the [current self-hosting guide](docs/self-hosting.md).

### Required for v1.0

- **Verify configuration isolation.** Exercise the [setup guide](docs/self-hosting.md) with a fresh fork. Confirm that missing settings stop Pages and scheduled health checks before any meal requests. Verify the configured fork contacts only its own service.
- **Keep paid scanning optional.** Start with scanning off. Planning, manual checks and claims must work without an AI key. To enable scanning, the operator registers their own owner device, stores a restricted OpenAI key in Supabase and confirms server-enforced spending limits. Use $0.10 per rolling 24 hours and $1 per rolling 31 days as suggested starting limits.

### High priority

- **Field check.** Run the [guided setup and verifier](docs/self-hosting.md) on a new operator’s fork. Confirm the first deployment, meal deletion and scheduled health target.
- **Measure the result.** Have a new operator time a clean installation and record any steps requiring source edits or help. Verify that no requests reached the original Forkcast backend.

## Other checks before v1.0

- **Real dinner.** Have newcomers join, divide a shared dish and find what they owe without coaching. Record where they need help.
- **Mobile accessibility.** Verify the [phone checklist](TESTING.md#phone-acceptance) with VoiceOver and larger text in Safari and the Home Screen app.
- **Recovery.** Test a longer outage, a stale receipt correction and recovery of owner access after losing a phone.
- **Recognition.** Review representative US receipts with difficult quantities, discounts and service charges. Keep manual correction available even when totals match.
- **Operations.** Check scan spending caps, provider key expiry and rotation, and expiry cleanup. Verify release and rollback procedures.

## Planned enhancement: restaurant search and address lookup

- Add optional place search/autocomplete to restaurant entry, including candidate restaurants in Places. Show names and addresses to distinguish branches; allow selection to populate the shared restaurant name and address, with a provider place identifier where permitted.
- Preserve manual entry and editing, including when lookup is disabled, unavailable or over quota. Offer a map/directions link for the selected address.
- Evaluate Google Places and alternatives before choosing a provider. Verify licensing, attribution and persistent storage rights for names, addresses and identifiers; do not assume search results may be stored indefinitely.
- Keep lookup optional for independent deployments. Use operator-controlled configuration, appropriate key restrictions, rate limits and spending controls; do not expose server credentials or introduce paid usage without approval. Test selection, ambiguous names, manual fallback and shared persistence.
- Schedule after the current v1.0 field-testing priorities unless explicitly reprioritized.

## Possible follow-ups

Defer one-click deployment and support for additional AI providers until the guided installation is reliable. QR enrollment and configurable guest renewal are also candidates for later evaluation. Other deferred ideas and product boundaries are listed in the [specification](SPEC.md#9-explicitly-deferred-enhancements).

See the [changelog](CHANGELOG.md) for shipped work.
