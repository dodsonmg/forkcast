# Deployment records

For maintainers verifying a deployment or comparing database history. Entries describe the state at release. See [changes by version](../CHANGELOG.md) for user-facing changes and [current test instructions](../TESTING.md) for repeatable checks.

## v1.3.1 Overview

Commit `5f81200` passed [candidate CI](https://github.com/dodsonmg/forkcast/actions/runs/53177374923) and [production CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/53177895662). The published v1.3.1 frontend in 320px Chromium with simulated meal responses showed the summary above the RSVP, TBD for unset plans, an updated count after saving, Change RSVP and the confirmed plan without horizontal overflow. No backend changes.

## v1.3.0 attendance

Commit `769823a` passed [candidate CI](https://github.com/dodsonmg/forkcast/actions/runs/53167599301). [Local attendance migration 20270101160000](../supabase/migrations/20270101160000_attendance.sql) maps to hosted `20270101164816`. The [hosted compatibility check](https://github.com/dodsonmg/forkcast/actions/runs/53168457165) passed after deploying meal function v22 and before publishing Pages.

[Production CI, Pages and live smoke](https://github.com/dodsonmg/forkcast/actions/runs/53168552309) passed. The published JS and CSS returned 200. The bundle identified v1.3.0 and the configured project. In a nine-request synthetic check, two unanswered participants saved parties of two and three. A fresh read showed five seats, then two after the second participant declined. Close returned 200 and readback returned 404.

## v1.2.1 restaurant help

Commit `8b07fb2` passed [candidate checks](https://github.com/dodsonmg/forkcast/actions/runs/53084603090) and [deployment and hosted smoke tests](https://github.com/dodsonmg/forkcast/actions/runs/53085052909). At 320px in Chrome, live Home → Help showed the duplicate and location label instructions without horizontal overflow. No backend changes.

## v1.2.0 meal QR codes and branch labels

Commit `5e19069` passed [candidate CI](https://github.com/dodsonmg/forkcast/actions/runs/53082825775) and [production checks and Pages deployment](https://github.com/dodsonmg/forkcast/actions/runs/53083439720). No database or function changes.

At 320px in hosted Chrome, the decoded QR matched the temporary meal link. One Google lookup populated the full restaurant name. The custom location label appeared with directions on their own line. Manual entry remained available. Closing the test meal returned 200 and a subsequent read returned 404.

## v1.1.2 inline restaurant entry

[Candidate CI](https://github.com/dodsonmg/forkcast/actions/runs/53072998620) and [production checks, Pages and smoke](https://github.com/dodsonmg/forkcast/actions/runs/53073531323) passed at `ed8dc6d`. No function or migration change.

Verified v1.1.2 in a clean 320px Chrome viewport. One live lookup filled the restaurant name. Directions appeared beneath it on one line. Switching off suggestions in Places kept Overview manual and made no further lookup. Deleting the synthetic meal returned 200 and a subsequent read returned 404.

## v1.1.1 restaurant selection

[Candidate CI](https://github.com/dodsonmg/forkcast/actions/runs/53064390942) passed at `8d64aa7`. Hosted migration `20270101005105` corresponds to [20270101004425_restaurant_identity.sql](../supabase/migrations/20270101004425_restaurant_identity.sql). Meal v21 matched the tested source. [Hosted health](https://github.com/dodsonmg/forkcast/actions/runs/53064972952) and [production checks, Pages and smoke](https://github.com/dodsonmg/forkcast/actions/runs/53065007710) passed.

Verified v1.1.1 in a clean browser. Selecting the same location from two different queries filled its full name and blocked a repeat suggestion. Different branches returned distinct IDs. Both synthetic meals were deleted and returned HTTP 404 afterward. Existing suggestions and ballots were left intact.

## v1.1.0 Google Places

[Candidate CI](https://github.com/dodsonmg/forkcast/actions/runs/53058630679) passed at `585a530`. Hosted migration `20270101000643` corresponds to [20261231234630_google_places.sql](../supabase/migrations/20261231234630_google_places.sql). Search started paused. Verified that anonymous clients cannot execute the reservation function. Hosted meal v20 matched the tested files and passed [post-migration health](https://github.com/dodsonmg/forkcast/actions/runs/53059789162).

[Production build, Pages deployment and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/53059840235) passed. A clean browser loaded v1.1.0 with `index-CcFosPeT.js` and `index-B6RqrlBl.css`. After activation, two synthetic restaurant searches returned the expected names and the saved directions link survived reload. Verified two reservations and no remaining test meal in Supabase after the cleanup script failed to print the delete response. The reservation count measures requests, not Google billing.

Pause restaurant search in Manage Forkcast before rollback. Keep the additive migration in place.

## v1.0.0 web release

[Candidate CI](https://github.com/dodsonmg/forkcast/actions/runs/53034216101) and [production CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/53034867399) passed at `421bd9a`. A clean Chrome session displayed v1.0.0 and received HTTP 200 for `index-DEqSfPQ9.js` and `index-CNjxx02c.css`. No migration or function change. For a frontend rollback, restore the v0.9.9 app from `814b532` under a higher patch version and follow the [release checks](../TESTING.md#release-checks).

- Installation isolation (#2) — missing configuration blocked hosted checks before fetch. Two simulated installations each routed all 12 smoke requests to their own endpoint. A fresh hosted fork remains unverified.
- Scanning and recovery (#3, #6) — disposable tests covered manual operation, pause and resume, both spending windows and recovery after lost responses. A replacement owner revoked a synthetic lost device. Repeating bootstrap for that device did not restore dashboard access.
- Operations (#8) — database assertions checked scheduled expiry and cascading cleanup. No paid scan, provider key rotation or production rollback was performed.

## v0.9.9 invitation history

[Production build, Pages deployment and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51502350775) passed at `814b532`.

Hosted migration `20261224033919` corresponds to [20261224040000_invitation_history.sql](../supabase/migrations/20261224040000_invitation_history.sql). Verified row-level security, denial of anonymous reads and the active hourly cleanup job. Deployed meal v17 from [tested commit 20303e7](https://github.com/dodsonmg/forkcast/actions/runs/51500597242). An unauthorized device rename returned HTTP 403.

## v0.9.8 installation guide and scan invitations

[Production checks, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51497656259) passed at `067a79a`. No migration or function change.

## v0.9.7 installation configuration

Deployed the meal Edge Function v16 from [tested commit f15f3dc](https://github.com/dodsonmg/forkcast/actions/runs/51463679649). The configured Pages origin reached request validation and a different origin was rejected with HTTP 403. No database migration was needed.

## v0.9.5 scan invitation migration

Hosted migration `20261223185648` corresponds to [20261223170000_scan_invite_window.sql](../supabase/migrations/20261223170000_scan_invite_window.sql). Verified the 24-hour default for new links. Existing deadlines are unchanged. [Feature checks](https://github.com/dodsonmg/forkcast/actions/runs/51388232259) and [post-migration hosted health](https://github.com/dodsonmg/forkcast/actions/runs/51412725064) passed. No function update required.

## v0.9.1 production

Deployed 9383bbe on December 23, 2026. [Production CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51246298904) passed. Live JavaScript, CSS and both guide images matched the tested build. The backend stayed at meal v14. Phone acceptance remains open.

[Feature checks](https://github.com/dodsonmg/forkcast/actions/runs/51244564465) cover automatic reconciliation, the six personal totals, invitation controls, the walkthrough and removal of the obsolete local store while reopening a shared meal. No new migration or Edge Function deployment is needed.

## v0.9.0 production

Production v0.9.0 (a252b3e) passed [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51238568860). Live JavaScript, CSS and both guide images matched the tested build. No backend changes. The user reported most device checks complete. A real group meal remains outstanding.

## v0.8.0 production

Released 5a0b57b on December 23, 2026. The two migrations below are already applied. Match by name before comparing ledgers. Do not reapply under the repository timestamps.

| Migration | Repository | Hosted |
| --- | --- | --- |
| scan_management | 20261223020000 | 20261223025112 |
| scan_invites | 20261223020100 | 20261223025307 |

The meal function v14 matched all five source files. [Backend health](https://github.com/dodsonmg/forkcast/actions/runs/51232394891) and [CI, Pages and live smoke](https://github.com/dodsonmg/forkcast/actions/runs/51232480989) passed. The hosted JavaScript, CSS and both guide images matched the build. One owner browser was enrolled. An unapproved browser received 403. The user reported all eight manual checks passed, covering dashboard access, owner identity, spending, pause and resume, guest enrollment, link reuse prevention, revocation and owner scanning.

## Earlier deployments

These records retain the original workflow links and migration identifiers. Do not replay historical migrations against an existing installation.

Production v0.7.2 (56ff5b4) passed [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51210435386). Live scripts, styles and guide images matched the tested build.

Production v0.7.1 (5d00f97) passed [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51202683256). The live JavaScript, CSS and both guide images matched the tested build.

Production v0.7.0 (fd577a1) passed [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51192817873). Live JavaScript, CSS and guide artwork matched the tested build.

Production v0.6.4 (24f3564) passed [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51190338001). Both live assets matched the build.

Production v0.6.3 (a359caa) passed [CI, Pages deployment and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51184852127). The live JS and CSS matched the tested build. Mobile Chromium covered first-tap replacement and second-tap cursor placement. Physical iPhone verification remains open.

Production v0.6.2 (0a088be) uses item_shares migration 20261222213804 and meal v13. [CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51176517248) passed. Live assets matched the build. A ten-request synthetic test verified two splits, no automatic claims, two diners claiming, rejection of undo with active claims, persistence and confirmed cleanup.

Production v0.6.1 (f9a2a97) uses meal v12 with the existing claims schema. [Production CI, Pages and hosted smoke](https://github.com/dodsonmg/forkcast/actions/runs/51149433570) passed. Live CSS and JavaScript matched the build byte for byte. Half-glass extraction used synthetic regression data. The user reported that v0.6.1 regression testing passed. Publisher controls worked but were hard to find under View full receipt.

Production v0.6.0 uses receipt_claims migration 20261222030907 and meal Edge Function v11. [Release verification](https://github.com/dodsonmg/forkcast/actions/runs/51039916717) passed build, Pages and hosted smoke. A separate nine-request synthetic test verified publication, two participant claims, rejection of excess quantity, tip persistence, deletion and loss of access after deletion.

Production v0.5.4 uses device_scans migration 20261222020331 and meal Edge Function v10. [Production run 50950393344](https://github.com/dodsonmg/forkcast/actions/runs/50950393344) passed build, deployment and hosted smoke. The archived migration filename matches the hosted timestamp.

Production v0.5.0 uses migrations 20261221230758 (receipts) and 20261221230804 (scan_limits) with meal function v6.

Production migration 20261221025604 (poll_stages) and meal function v4 passed [hosted health](https://github.com/dodsonmg/forkcast/actions/runs/50717663787). A separate 12-request synthetic check verified independent stages, voting, confirmation, reopening, ballot retention and deletion.

Production migration 20261221021327 (places) and meal function v3 use the SQL and API tested in [run #51](https://github.com/dodsonmg/forkcast/actions/runs/50710876621). A ten-request hosted test confirmed two participants could suggest, rank, retrieve, confirm and remove options. The synthetic meal was closed.

The [post-migration health check](https://github.com/dodsonmg/forkcast/actions/runs/50712812337) passed.

Feature run [#44](https://github.com/dodsonmg/forkcast/actions/runs/50694125349) passed all layers. Supabase assigned the tested shared_dates SQL version 20261220232550. The migration filename now matches the hosted ledger. The meal function was version 2 with custom capability checks. [Hosted health](https://github.com/dodsonmg/forkcast/actions/runs/50694601887) passed after migration. A separate synthetic seven-request poll check verified creation, joining, proposing, voting, reading back the other participant's choice, confirmation and deletion.

User reported PASS for all eight manual checks: create, share, join, participant identities, edit shared details, close/reopen app, reopen invitation without duplicate identity, and delete. Hosted smoke test passed 11 requests (Actions run 50687082720). v0.2.1 passed the full local suite (#39), then main deployment and automatic hosted smoke (#40). Feature branch CI passed in #41.
