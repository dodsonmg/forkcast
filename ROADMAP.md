# Roadmap

- v0.1.1: local prototype and interface refinements.
- v0.2: shared event lifecycle, links and participants. Complete: hosted smoke test passed (11 requests), two-device manual acceptance passed (8/8) on December 20, 2026.
- v0.2.1: local test stack, migration archive and CI gates; verified and promoted to main. Pages deployment and hosted smoke passed in run #40.
- v0.3: collaborative date voting with participant votes, ties and manual confirmation.
- v0.3.1: in-app refresh, compact date voting and date unconfirmation.
- v0.4: shared Places, ranked ballots and instant-runoff results implemented.
- v0.4.1: matching date and restaurant results panels and pasted invitations on Home.
- v0.4.2: independent shared stages for Dates and Places.
- Overview cleanup: keep date reopening controls on Dates.
- v0.5.0 • mobile JPEG compatibility and scan settlement, benchmarked GPT-4.1 mini, added local photo trimming and disabled-scan feedback and implemented [owner-funded receipt scanning, manual entry, review and publication](RECEIPTS.md).
- Receipt editing refinement • support fractional prices, percentage-labeled tax, whole-check review and service-inclusive subtotals.
- v0.5.4 • browser scan grants, compact receipt editing, validation, publisher replacement and release version checks.
- v0.5.5 • clearer receipt options and a distinct review confirmation.
- v0.6.0 • released • whole-item claims for individuals and households, publisher-set tip, proportional charges, automatic reconciliation, split evenly and six-diner regression coverage.
- v0.6.1 • mobile receipt alignment, half-glass scan handling, clearer claim lists and group totals and simpler published check controls (released).
- v0.6.3 • faster numeric entry in Split (released).
- v0.6.4 • whole and shared labels, exact personal line costs and subtotal (released).
- v0.7.0 • released • stick-figure Help, automatic updates and draggable restaurant rankings.
- v0.7.1 • six-panel Split guide, receipt photo controls, meal invitations on Overview and Split and inline control labels in Help (released).
- v0.7.2 • consistent mobile button sizing (released).
- v0.8 • scan permission check, device enrollment, authorization and access management (released and accepted).
- v0.9 • security, accessibility, reliability and group testing (released, manual acceptance pending).
- v0.9.1 • simplify Split invitations, help and personal totals and retire the local prototype (in development).
- v1.0: release after acceptance testing.

## Released in v0.7.0 • Dates and Places

- Automatically refresh suggestions, votes, results and confirmations while viewing the meal. Preserve unsaved edits and the current tab.
- Let diners drag restaurant tiles up and down to rank them. Keep the arrows as an accessible alternative.

## Released in v0.7.0 • illustrated introduction and help

Offer a short, skippable cartoon walkthrough that people can reopen from Help. Show both the host and invited diner. Let someone opening a meal link join directly.

1. Create a meal and share its link. Show a friend joining by name.
2. Suggest and vote on dates and places, or go straight to Split.
3. Scan or enter a check, review the amounts and publish. Show publishers where to find Correct check and Replace check under View full receipt.
4. Claim items, check the personal total and use − to release an item.

## v0.6.2 • shared items released

Batch equal splits of individual dishes with explicit claiming and undo. Keep one-tap whole claims and the separate Split evenly calculator.

## Scan approval • v0.8 implementation and follow-up

The v0.7.2 production baseline supports operator-approved browser IDs across meals, with an expiry and a scan allowance. A meal invitation alone never grants paid scanning. Voting, claiming items and viewing results remain available to invited participants without scan approval.

- Enroll a browser once through a private, expiring, single-use link or QR code. Keep ordinary updates seamless. Explain when separate browser storage, a new phone or cleared site data requires enrollment again.
- Give the owner persistent access across meals without a per-device scan count. Retain global daily and monthly spending limits, server-side membership checks and the emergency off switch.
- Let the owner approve trusted friends individually, opt devices into automatic renewal or issue expiring guest grants. Never renew revoked access.
- Provide an owner-only dashboard for device approvals, immediate revocation, usage and spending limits. Keep receipt photos and credentials out of the dashboard.
- Keep participation account-free. Verify link reuse prevention, expiry, renewal, revocation and concurrent budget enforcement before rollout.
