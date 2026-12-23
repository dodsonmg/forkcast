# Meal Planner Web App — Codex Implementation Specification
Working specification • receipt planning revision

## 1. Purpose and scope
Build a mobile-first web app for the owner and invited friends with account-free participation in small groups planning meals and splitting checks. Each meal is an independent temporary event accessible by a cryptographically random share URL. Three tools—Dates, Places, Split—are independent, not sequential. A device-local Home lists joined events. No email invitations, contacts, payments, permanent profiles, or real-time collaboration requirement.

## 2. User journeys
- Create Meal: one tap creates an event with editable default name (“New Meal — [date]”), opens meal overview.
- Split a Check: one tap creates the same event but opens receipt scan directly. Date and restaurant remain optional.
- Join: open shared URL, confirm/edit locally remembered preferred display name, receive event-specific participant identity, add event to Home.
- Home: list locally remembered active events with name, known date and restaurant; open overview; clear deleted/expired entries. No cross-device recovery.
- Overview: show confirmed date, restaurant, current results; rename, share (copy URL), access Dates/Places/Split, return Home, close/delete event.
- Dates: any participant can add date-only options, choose Yes/Maybe/No per option, edit vote; autosave with saving/error feedback; see counts and expandable voter names; highlight highest Yes count, Maybe as tiebreak; anyone can manually confirm a date. Manual date entry skips polling.
- Places: any participant can type restaurant names, add/remove options, manually select a restaurant or vote. My Ranking and Results are two modes within one Places screen. Partial rankings supported; dragging a ranked name or using up/down arrows reorders ranked options; unranked options may be added to ranking. Save changes and show current instant-runoff leader and concise results. Individual ballots need not appear in main results.
- Split: one person photographs/uploads receipt; authorized owner-funded receipt recognition or manual entry, deterministic financial validation, local side-by-side image review and correction of names, quantities, unit/line prices, subtotal, tax, discounts, included gratuity/service charges. Only confirmed structured receipt data is published to the meal. For hosted recognition, disclose the provider and obtain consent before transmitting the image through the protected backend. Other participants see clean item selection interface, not photo. Participants claim whole quantities and see provisional totals, reconciliation warnings and final amounts owed. No payer tracking or payment integration.

## 3. Financial and receipt rules
- Treat repeated identical products as one line with quantity, avoiding competing claims to distinct units.
- Preserve original OCR text locally during review, identify uncertain lines and arithmetic mismatches; manual corrections take precedence.
- Detect strings such as 'gratuity included', 'automatic gratuity', 'service charge'; prominently flag and request confirmation. Service charge is not automatically assumed to be a tip. If included gratuity confirmed, default additional tip to $0; never count included amount twice.
- Only the receipt publisher sets the check-wide additional tip, as a fixed amount or a percentage of the discounted pretax subtotal. Keep this separate from the printed total. Reconcile participant totals to the printed total plus the additional tip.
- Use integer cents for monetary calculations and deterministic remainder allocation so participant totals sum exactly to bill total.
- Flag under/overallocated quantities, receipt/subtotal mismatches. Mark totals provisional until reconciled.
- Apply item discounts to their items, then distribute check-wide discounts proportionally. Allocate tax and tip by discounted pretax share. Keep service charges distinct. Ask the scanner to classify ambiguous charges, discounts, gratuity and tax-inclusive pricing before confirmation. Never count included charges twice.
- A participant may claim for a household. Use plus and minus controls for whole units or individual equal shares. Any participant can edit multiple unclaimed splits together. Saving claims nothing. Set the count to 1 to undo. Lock claimed splits until released. Each unit belongs to one participant. Someone covering other diners can claim their items without adding them to the meal. Keep provisional amounts visible until all discrepancies resolve.
- Autosave claims atomically. Show remaining quantities under Available and hide exhausted rows. Keep personal claims under Your items. A release restores availability. On a collision, refresh availability and explain the conflict without losing other claims.
- Keep claims editable. Show the personal total in both the sticky summary and the breakdown. Open the breakdown on reconciliation and allow manual collapse. Closing a browser preserves saved claims. Reconcile automatically when quantities and amounts balance, even if some participants never claim anything. Recalculate after edits.
- The scanner reviews the private draft and publishes only confirmed structured fields. Allow later corrections with version checks, warn before affecting claims, retain unaffected claims by stable line ID and flag incompatible claims for review.
- Split entry prioritizes Scan receipt (camera or existing image). Enter items manually opens the same editor. Split evenly is a secondary shortcut using the total including tax, additional tip and headcount. Apply deterministic penny rounding. No receipt required.

## 4. Persistence and security
- Backend: Supabase or Firebase (final choice at implementation kickoff); backend owns event data and enforces access checks.
- Browser localStorage: preferred display name, event URLs/IDs and event-specific participant credentials. Clear stale entries when events expire.
- Use unpredictable high-entropy event access tokens, not short guessable hashes. Event link grants group access; participant token identifies a device's ballot/allocations. No passwords/accounts; acknowledge impersonation risk and loss of identity on new device.
- V1 equal permissions for all participants; centralize authorization so organizer-only roles can be added later. Server-side checks required, not merely hidden buttons.
- Refresh on opening, saving, returning to the visible meal and every ten seconds while visible and idle. Preserve unsaved edits and manual refresh; no persistent realtime subscription required. Concurrent edits must not silently overwrite unrelated data; use per-participant writes for votes and allocations and version checks for shared receipt edits.
- Explicit Close/Delete prompts for confirmation and immediately deletes event and related server data.
- Automatic expiry: 30 days after scheduled meal date if set, otherwise 30 days after creation. Ensure changing/clearing date recalculates expiry; define safe handling of dates in past and long-term future. Scheduled cleanup job required.
- Apply basic input validation, size limits, upload restrictions and rate limiting; avoid exposing backend admin secrets in browser. Keep images local unless the scanner explicitly chooses authorized hosted recognition. Follow the access, retention and budget requirements in [the receipt plan](RECEIPTS.md).

## 5. Suggested data entities
Event(id, access_token_hash, name, confirmed_date?, confirmed_restaurant?, created_at, expires_at, deleted_at?)
Participant(id, event_id, display_name, participant_token_hash)
DateOption(id, event_id, calendar_date)
DateVote(event_id, option_id, participant_id, choice)
RestaurantOption(id, event_id, name)
RestaurantRanking(event_id, participant_id, ordered_option_ids)
Receipt(id, event_id, version, subtotal_cents, tax_cents, included_gratuity_cents, other_fee_cents, additional_tip_cents, status)
ReceiptLine(id, receipt_id, description, quantity, line_total_cents)
Allocation(receipt_line_id, participant_id, quantity)
Exact schema to be finalized with database choice and reconciliation rules.

## 6. Voting definitions
- Dates: show counts; rank by Yes descending then Maybe descending; ties remain visibly tied until manually confirmed.
- Places: instant-runoff with incomplete ballots; eliminate lowest first-choice option each round, transfer to next ranked remaining option, exhausted ballots excluded from continuing-vote majority denominator. Specify deterministic tie handling and show tie when no unique outcome; do not misrepresent a plurality as a majority. Recompute when options/rankings change.

## 7. Screens and UI
Mobile-first responsive: Home, Meal Overview, Dates (cards), Places (My Ranking/Results), Split (Scan/Review/Select/Results). Persistent clear return to Home and meal context. Large touch targets, accessible buttons, status feedback and confirmation for destructive actions. Avoid forcing a fixed workflow.

## 8. Testing and acceptance checklist
- [ ] One-tap Create Meal generates editable name and unique share URL.
- [ ] One-tap Split a Check creates event and opens scanner, without requiring date/place.
- [ ] Opening link joins event; same browser resumes participant; another device can join but doesn't automatically inherit identity.
- [ ] Multiple events appear on device-local Home; deleted events disappear.
- [ ] Dates can be added, voted on and changed; autosave and visible results work; ties and manual confirmation behave correctly.
- [ ] Places accepts manual entries, partial rankings, arrow reordering; instant-runoff with exhausted ballots and ties matches reference test vectors.
- [ ] OCR tested on 15–20 real receipts including blur, discounts, duplicate items, abbreviated lines, included gratuity and service charges; separate recognition errors from parsing errors.
- [ ] Scanning user can review photo locally and edit every extracted field; other users see only confirmed structured items.
- [ ] Receipt totals reconcile; household claims, duplicate quantities, proportional tax/tip and penny rounding match independently calculated expected totals.
- [ ] Included gratuity does not get double-counted; extra tip defaults to zero if included.
- [ ] Under- and over-allocation are flagged; no silent finalization.
- [ ] 3–4 browser-session end-to-end tests cover asynchronous updates, refresh, offline errors, simultaneous selections and deletion while open.
- [ ] Closing prompts confirmation and deletes immediately; expiry job deletes abandoned events on schedule.
- [ ] Accessibility checks for keyboard, labels, focus, color contrast, screen-reader status.
- [ ] Automated unit tests for parser, vote tabulation and money calculations; integration tests for backend access control and cleanup; E2E tests for core flows.

## 9. Explicitly deferred enhancements
- Time-specific scheduling and time zones.
- Collaborative receipt photo sharing, corrections by multiple people and conflict-safe shared editing.
- Payer tracking, reimbursements and Venmo/payment links.
- Organizer-only administrative permissions.
- Public paid scanning, user-supplied provider keys and multi-tenant billing.
- Cross-device identity recovery and personal Home sync.
- Restaurant search/maps integration.

## 10. Build guidance
Deliver in small, reviewable increments: (1) shell and mock-data UI, (2) event/link/participant persistence, (3) date poll, (4) restaurant ranking and tabulation, (5) receipt OCR/review, (6) allocation/calculation, (7) cleanup/security/hardening. Include tests with each increment. See [the receipt implementation plan](RECEIPTS.md) for sequencing and acceptance tests.