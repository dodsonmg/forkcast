# Roadmap

## Next up

### v0.9.9 · Scan invitation history

Add a compact, owner-only history to **Manage Forkcast** so the owner can see which friends may need a fresh link.

- Show the owner’s device label, Guest or Trusted access, and whether each invitation is pending, accepted, expired unused or canceled.
- Record acceptance only when a device successfully redeems the link. Show the local acceptance date and time, scan usage and remaining Guest credits. Keep acceptance visible if access later expires or is revoked.
- Explain that the label identifies the intended recipient. A forwarded link cannot verify who redeemed it.
- Keep private links and credentials out of history. Use a limited retention period and leave unknown past acceptance times blank.

### v0.9.9 · Scan invitation controls

- In **Manage Forkcast**, let owners edit the private label on a pending invitation or authorized device. Preserve the link, access level, deadlines, usage history and remaining credits. Leave meal display names unchanged.
- On Home, offer a compact **Use a private scan link** option. Let recipients paste the link and tap **Accept and enable scanning here** without creating or joining a meal. Keep the existing Split entry point.
- Explain that the 24-hour deadline applies only to acceptance. No receipt is required. Show the resulting Guest limits or Trusted access duration on success.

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

## Possible follow-ups

Defer one-click deployment and support for additional AI providers until the guided installation is reliable. QR enrollment and configurable guest renewal are also candidates for later evaluation. Other deferred ideas and product boundaries are listed in the [specification](SPEC.md#9-explicitly-deferred-enhancements).

See the [changelog](CHANGELOG.md) for shipped work.
