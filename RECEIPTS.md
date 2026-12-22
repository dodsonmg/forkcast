# Receipt implementation plan

[Product rules](SPEC.md#3-financial-and-receipt-rules) apply to all paths. Keep Split available without a date or restaurant.

## v0.5 • Capture, review and publish

1. Establish an OCR baseline. [Review the sample set](tests/receipts/README.md), verify expected text against images and record raw recognition separately from parsing. Validate on 15–20 representative real checks before claiming field accuracy.
2. Build a local receipt draft with stable line IDs, integer cents and editable item names, quantities, unit prices, line totals, discounts, tax, charges, gratuity and printed total. Manual entry works with OCR unavailable.
3. Use the protected owner-funded recognition path below. Support camera and photo library, orientation correction, progress, cancellation and explicit retry. Offer manual entry without sending an image. Release local resources on discard.
4. Validate the model response against a fixed schema and check arithmetic deterministically. Merge identical items only when prices and discounts match. Preserve uncertain rows. Show a zoomable original alongside the editable draft or toggle on narrow screens. Never overwrite manual corrections. Highlight subtotal and total differences in cents and require charge classification.
5. Publish only confirmed structured data via the existing authenticated meal API. Validate payloads server-side, check receipt version, reject stale edits and cascade cleanup on close or expiry. Other participants see the clean itemized check on refresh. Only the scanner edits the receipt.
6. Exercise two independent sessions on disposable Supabase. Check that only authorized scans send images and only confirmed drafts become visible to other participants, offline retry, invalid credentials, stale edits, cross-meal isolation and deletion. Test real iPhone Safari and Home Screen capture, long and faint checks, glare, abbreviated lines, discounts, included tips and service charges. Run all repository gates before release.

## Owner-funded scanning • planned, disabled by default

- Scope the hosted instance to the owner and invited friends. Keep the repository reusable. Require an owner-issued, revocable grant for new meal creation on the private instance. Existing meal invitations still support account-free participation. Decide the migration path for existing devices before switching on the gate.
- Start with owner-only scanning. Allow the owner to delegate scanning explicitly to individual friends with expiring, revocable grants. A public visitor, copied meal link, ordinary participant token or client-side flag cannot authorize a paid request. Check grants, event membership and expiry on the server. Keep manual entry available.
- Store one restricted project key in Supabase Edge Function secrets. Never put it in GitHub, Vite, a URL, browser storage or a chat. Pin the provider, model and response size server-side. No general-purpose AI proxy. Reject unexpected file types, excessive dimensions and oversized bodies before calling the provider.
- Require explicit provider, pricing, retention terms and budget approval before enabling. Show the recipient and data policy before transmission. Crop unnecessary identifiers, strip metadata, stream through the server, and never persist or log images, extracted text, model payloads or secrets. Publish only approved fields. Verify provider retention independently.
- Atomically reserve the worst-case cost against global daily and monthly budgets and per-grant scan caps before dispatch. Reject requests if pricing, available budget or authorization is uncertain. Enforce request deduplication and concurrency limits, reconcile known cost afterward and retain reservations on ambiguous failures. Add a kill switch. Provider billing alerts alone do not enforce a hard cap.
- Benchmark a single paid candidate against the same fixtures only after approval. Compare item and price pairing, quantities, signed adjustments, totals, reconciliation, edit burden, latency and actual cost. Include permission-cleared US checks. Keep paid requests out of routine CI. Test access denial, revocation, parallel spending, duplicate retries and redaction with a local test provider.

## v0.6 • Claim and reconcile

Add per-participant claims, whole quantities for households, correction warnings and provisional totals. Keep Split evenly secondary. No payments or payer tracking.

- Race two participants for the last unit. Accept exactly one claim and show “That item was just claimed” to the other participant. Repeat with two available units and accept both claims.
- Close a browser before Done. Verify that its saved claims count toward reconciliation. Release one unit after reconciliation and verify that it reappears and totals become provisional.
- With discounted pretax amounts of $30 and $20, the publisher’s 20% tip and a fixed $10 tip both allocate $6 and $4. With gratuity already included, verify the default additional tip is zero.
- For three $12 pizzas, A claims two for their household and B claims one. Expect $24 and $12 before charges. No other participant is required.
- A $3 item discount on A’s $23 and a $3 check discount across A and B’s remaining $20 and $10 give $18 and $9. With $2.70 tax and $5.40 tip, expect $23.40 and $11.70.
- $100 already including tax and gratuity, split three ways with no additional tip, gives $33.34, $33.33 and $33.33.
- Reject reconciliation for missing or excessive quantities. Editing one line must preserve unrelated claims. Test simultaneous claims, removed items and all-zero discount bases. Ask for clarification on ambiguous fee allocation instead of silently assuming a rule.

## Development status
[Benchmark run](https://github.com/dodsonmg/forkcast/actions/runs/50862275600) used GPT-4.1 mini (2025-04-14). The 15 CORD photographs yielded 145/149 reference text matches, 64/67 item-price pairs, 6 unmatched predicted rows and 14/15 correct structured totals. The 5 synthetic USD images yielded 50/50, 15/16, 1 and 5/5 respectively. Mean elapsed time was 3.71 s for photos and 2.84 s for synthetic examples. The token-based estimate was $0.012216 total. These are preliminary matches against fixture annotations. Quantity, discounts, human corrections and representative US photo accuracy still need review.

Production uses 20261221230758_receipts and 20261221230804_scan_limits with meal function v6. Older clients ignore the new snapshot field. Roll back the client first and keep the additive tables.

The owner can issue a short-lived private scan_grants row through trusted database administration after verifying the participant UUID in the meal. Set actor, until_at and remaining (1–20). Delete the grant to revoke. This is per identity per meal. Never expose grant writes to the client. A separate restricted FORKCAST_VISION_KEY and FORKCAST_SCANS set to approved-4.1-mini-040-160 are both required in Edge secrets. Remove the latter to disable. Do not enable until pricing, retention, access and budget are approved. Reservations hold $0.01 with proposed rolling $0.10/24h and $1/31d limits. Only one dispatch at a time with a two-minute timeout. Unknown outcomes retain full cost. The request UUID ledger survives meal deletion for replay and budget checks.

During acceptance use disposable meals. Check manual edits, offline retry, two-party refresh, conflicting corrections and deletion. A real-device grant trial still needs approval. Test Safari and Home Screen JPEG encoding, crop sensitive details before selection, review ambiguous rows and classify charges manually. Drafts and re-encoded previews are memory only. Local trimming removes headers and footers. No automatic merging, private meal creation gate or allocations in this increment.

## v0.5.4 rollout and operator notes
After approval, apply the device_scans migration, deploy the meal function directory, then promote Pages. Existing meal grants work during rollout. Keep the old RPCs until rollback is no longer needed. A rollback can restore the prior function and client without dropping the new table.

Split → Scan access displays a SHA-256 approval ID. Verify its origin with the person privately. Never ask for the browser token. Approve only known users via a trusted database admin session. Bind the verified 64-character ID to $1 in the following statements.

```sql
insert into forkcast_private.scan_devices(approval_id,until_at,remaining)
values ($1,now()+interval '30 days',20);
-- To revoke just this browser grant
delete from forkcast_private.scan_devices where approval_id=$1;
```

The example uses a 30-day window and 20 total scans across meals. Renewal requires operator action. The separate provider key may expire earlier. Single-meal grants are consumed first and must be revoked independently if necessary. Active membership is required on each request. Only a check's publisher can scan its replacement. No image goes to the provider without a successful reservation.

This is a browser storage credential. Anyone with a copy can use the remaining allowance. Same-origin scripts have access, including other Pages projects under the same host. Clear browser data only after considering the impact on meal identities. Revoke lost device grants independently of clearing data. The global kill switch and spending limits remain in effect.

Replacement uses the same owner and version checks as correction and generates new line IDs. In v0.6, warn before clearing claims during replacement and do so atomically. Ordinary edits retain unaffected claims.

### v0.6 implementation and release order
The event lock serializes receipt publication and quantity changes. Each write checks the bill version and previous personal quantity. Claims do not advance the bill version. Updates preserve IDs where name, unit price and remaining capacity allow. The server requires explicit acknowledgement before releasing incompatible claims. Replacement clears all claims. Close and expiry cascade. The existing authenticated event implementation moves to the private schema behind a service-only wrapper.

Each line discount is allocated by quantity. Check discounts, service, tax, included gratuity and extra tip use proportional allocation with a provisional bucket for outstanding units. Remainder pennies follow largest fractional remainder then stable participant ID. Included tax appears separately but is never added twice. A percentage sets an amount on the discounted pretax subtotal at publication. Corrections keep the existing dollar tip until explicitly changed. Zero subtotal with nonzero charges needs review. Split evenly is a local alternative. Open Split views refresh every ten seconds while visible.

After approval apply receipt_claims, deploy the meal function directory, and promote the tested frontend. The old client ignores new snapshot fields. Refresh old clients before editing claimed checks. If necessary restore the previous frontend while retaining the new database wrapper and function so existing claims remain protected. Verify hosted smoke and multi-device acceptance before announcing release.
