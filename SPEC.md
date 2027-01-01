# Forkcast product specification

Product requirements and acceptance targets for v1.0.

## 1. Purpose and scope
Build a mobile-first web app for the owner and invited friends with account-free participation in small groups planning meals and splitting checks. Each meal is an independent temporary event accessible by a cryptographically random share URL. Three tools—Dates, Places, Split—are independent, not sequential. A device-local Home lists joined events. No email invitations, contacts, payments, permanent profiles, or real-time collaboration requirement.

## 2. User journeys
- Create Meal: confirm a display name to create an event with editable default name (“New Meal — [date]”), opens meal overview.
- Split a Check: confirm a display name to create the same event and open Split directly. Date and restaurant remain optional.
- Join: open shared URL, confirm/edit locally remembered preferred display name, receive event-specific participant identity, add event to Home.
- Home: list locally remembered active events with name, known date and restaurant; open overview; clear deleted/expired entries. Home includes Help. Owner browsers also show Manage Forkcast. There is no cross-device recovery of meal identity.
- Overview: lead with Where, When and the confirmed headcount. Show TBD for an unset restaurant or date. Place personal RSVP controls below the summary and collapse saved responses behind Change RSVP. Keep the name, date and restaurant editor collapsed behind Edit meal details. Preserve drafts when hidden. Show confirmed date, restaurant, current results; rename, share (copy URL, native sharing or a locally generated meal QR code), access Dates/Places/Split, return Home, close/delete event.
- RSVP on Overview at any time. Each participant can save or change Yes with a party size of 1–99 including themselves, or No. Start at one and adjust with minus and plus buttons. Show replies and nonresponses by name. Sum only explicit Yes party sizes for reservations. Replies persist across plan edits and never affect voting or Split.
- Dates: any participant can add date-only options, choose Yes/Maybe/No per option, edit vote; autosave with saving/error feedback; see counts and expandable voter names; highlight highest Yes count, Maybe as tiebreak; anyone can manually confirm a date. Manual date entry skips polling.
- Restaurant lookup is opt-in per installation. Use one restaurant field with clearly disclosed inline suggestions and a device-local manual-only setting. Keep manual entry available. Fill the restaurant field with the selected name. Share the confirmed label and optional Google place ID. Reject duplicate place IDs within each meal. Keep user-entered location labels visible through ranking and confirmation. Different locations can share a name if their labels distinguish them. Never send meal credentials to Google. Reserve usage before dispatch and fail closed when paused or over quota.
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
- Split entry prioritizes Scan receipt (camera or existing image). Enter items manually opens the same editor. Apply deterministic penny rounding to item shares and charges.

## 4. Persistence and security
- Backend: Supabase; backend owns event data and enforces access checks.
- Browser localStorage: preferred display name, event URLs/IDs and event-specific participant credentials. Clear stale entries when events expire.
- Use unpredictable high-entropy event access tokens, not short guessable hashes. Event link grants group access; participant token identifies a device's ballot/allocations. No passwords/accounts; acknowledge impersonation risk and loss of identity on new device.
- All participants can change poll stages and confirm decisions. Only the publisher can edit a shared receipt. Scanning and owner administration require independent server-side authorization. See [scan access](ACCESS.md).
- Refresh on opening, saving, returning to the visible meal and every ten seconds while visible and idle. Preserve unsaved edits. Show retry or reload controls only during recovery. Keep directions links on their own line below restaurant names; no persistent realtime subscription required. Concurrent edits must not silently overwrite unrelated data; use per-participant writes for votes and allocations and version checks for shared receipt edits.
- Explicit Close/Delete prompts for confirmation and immediately deletes event and related server data.
- Automatic expiry: 30 days after scheduled meal date if set, otherwise 30 days after creation. Ensure changing/clearing date recalculates expiry; define safe handling of dates in past and long-term future. Scheduled cleanup job required.
- Guest and Trusted scan invitations are single-use, cancelable and valid for 24 hours from issue. Guest access lasts 7 days or 10 scans from redemption, whichever comes first. Trusted access lasts until revoked. Owner approval requires a verified device ID.
- Offer private scan link acceptance on Home and Split. Only owners may rename devices or pending invitations and see the last 31 days of invitation outcomes. Record acceptance atomically with redemption and keep identity claims separate from private labels.
- Show installation targets before any changes. Verify the published frontend and workflow configuration before creating a synthetic two-person split. Check permission without an image and clean up on failure.
- Require explicit project and frontend origin configuration for hosted builds, functions and smoke checks. Keep development and automated regression tests isolated from hosted services. Manual entry must work without paid scanning.
- Apply basic input validation, size limits, upload restrictions and rate limiting; avoid exposing backend admin secrets in browser. Keep images local unless the scanner explicitly chooses authorized hosted recognition. Follow the access, retention and budget requirements in [receipt handling](RECEIPTS.md).

## 5. Persistence model

The [versioned SQL](supabase/migrations) defines private event, participant, option, ballot, receipt, split, claim, device, invitation and usage data. See [architecture](ARCHITECTURE.md) for credential and transaction boundaries.

## 6. Voting definitions
- Dates: show counts; rank by Yes descending then Maybe descending; ties remain visibly tied until manually confirmed.
- Places: instant-runoff with incomplete ballots; eliminate lowest first-choice option each round, transfer to next ranked remaining option, exhausted ballots excluded from continuing-vote majority denominator. Specify deterministic tie handling and show tie when no unique outcome; do not misrepresent a plurality as a majority. Recompute when options/rankings change.

## 7. Screens and UI
Mobile-first responsive: Home, Meal Overview, Dates (cards), Places (My Ranking/Results), Split (capture, review and editable claims with live totals). Persistent clear return to Home and meal context. Large touch targets, accessible buttons, status feedback and confirmation for destructive actions. Avoid forcing a fixed workflow.

General Help on Home opens with optional Home Screen setup and the storage distinction, and ends with switching between saved meals. Split has a dedicated walkthrough. Keep sharing visible on Overview. On Split, always start with invitations collapsed behind the share icon. QR codes encode the meal invitation only and close when the document is hidden. Use a full-width add button below the input on both suggestion forms. Check scan permission without a photo when the scanner becomes visible. Disable photo selection until approved and keep manual entry available. Put scan access help under More options.

## 8. Release acceptance checklist (reusable template)

Copy this checklist for each release. Leave the template blank here. Record verified results and outstanding manual checks in the deployment record. See [test procedures](TESTING.md) and [deployment records](docs/deployments.md).
- [ ] Create meal after name confirmation generates editable name and unique share URL.
- [ ] Split a check after name confirmation creates an event and opens Split, without requiring date/place.
- [ ] Opening a link allows joining by name; same browser resumes participant; another device can join but doesn't automatically inherit identity.
- [ ] Decode the QR in Overview and Split. Both codes match the invitation link and a new browser can join by name.
- [ ] Multiple events appear on device-local Home; deleted events disappear.
- [ ] Dates can be added, voted on and changed; autosave and visible results work; ties and manual confirmation behave correctly.
- [ ] Places accepts manual entries, partial rankings, drag and arrow reordering; instant-runoff with exhausted ballots and ties matches reference test vectors.
- [ ] Selecting a Google result fills the full name. Places rejects a repeated place ID. Distinct branches keep their labels and directions through ranking and confirmation.
- [ ] Changing the location label preserves directions. Editing the restaurant name clears the link. Turning suggestions off before typing prevents lookups and still allows manual entry.
- [ ] OCR tested on 15–20 real receipts including blur, discounts, duplicate items, abbreviated lines, included gratuity and service charges; separate recognition errors from parsing errors.
- [ ] Scanning user can review photo locally and edit every extracted field; other users see only confirmed structured items.
- [ ] Receipt totals reconcile; household claims, duplicate quantities, proportional tax/tip and penny rounding match independently calculated expected totals.
- [ ] Included gratuity does not get double-counted; extra tip defaults to zero if included.
- [ ] Under- and over-allocation are flagged; no silent finalization.
- [ ] Multi-session end-to-end tests cover asynchronous updates, refresh, offline errors, simultaneous selections and deletion while open.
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
- Embedded maps, restaurant reviews and photos.

## 10. Build guidance

Keep changes independently testable. Follow [the engineering instructions](AGENTS.md) and [release checks](TESTING.md). Use disposable Supabase for routine verification and leave paid scans disabled in CI.
