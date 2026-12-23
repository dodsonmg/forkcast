# Changelog

## 0.9.1 (unreleased)
- Retire Local meals & example tools. Remove the old prototype meals from each browser on startup.
- Keep item controls visible, show the personal total in the breakdown and open it when reconciled.
- Collapse invitations on multi-person checks. Keep general Help on Home and the split walkthrough in Split.

## 0.9.0
- Recover lost create and join replies with a read. Move keyboard focus to the new screen heading. Reject pasted scan URLs with embedded credentials.
- Exercise concurrent claims with twelve diners.

## 0.8.0
- Add private single-use guest and trusted invitations, owner dashboard, revocation, usage and pause controls.
- Add service-only device management and persistent owner scanning under shared spending limits.
- Check scan permission for the current meal without selecting or sending a receipt.

## 0.7.2
- Match stacked receipt actions and paired tip and guide buttons. Keep compact controls at least 44 px across.

## 0.7.1
- Add a six-panel stick-figure walkthrough for sharing a check, available from Split and Help.
- Share the meal from Split without interrupting a private receipt draft.
- Show the selected receipt above matching photo controls and distinguish the upload action.
- Copy the meal invitation directly from Overview or Split, with a manual fallback when clipboard access is unavailable.
- Highlight button and tab names throughout Help.

## 0.7.0
- Add a four-step illustrated guide, automatic meal updates and drag controls alongside ranking arrows.

## 0.6.4
- Label shared dishes and align personal portion costs above a subtotal with check discounts shown separately.

## 0.6.3
- Select numeric values on first focus in receipt editing and Split evenly. Show muted zero defaults for optional discounts, charges and tips.

## 0.6.2
- Batch equal item splits, reversible until claimed. Each diner claims shares explicitly.

## 0.6.1
- Completed user acceptance testing. Recorded feedback on finding the receipt editing controls.
- Distinguish claimed items from available items with separate labeled sections.
- Keep half-glass sizes in the description when the scan shows a separate count.
- Separate the printed check and tip from the column of diner shares. Add a rule above the group total.
- Simplify published checks with one personal total, receipt editing under View full receipt and meal controls under More options.
- Keep receipt inputs aligned when price guidance wraps below a field.

## 0.6.0
- Exercise a full six-diner check with simultaneous transfers and penny-level verification.
- Add whole-unit household claims, live provisional amounts, group totals and automatic reconciliation.
- Add a publisher-set extra tip, deterministic penny allocation and a standalone even split.
- Align receipt checkboxes beside their labels and distinguish the final review confirmation.
- Document planned device enrollment, renewal and owner controls for paid scans.

## 0.5.4
- Add revocable browser scan grants alongside single-meal grants.
- Show editable receipt summaries and field-specific feedback. Support confirmed publisher replacement.
- Read both version labels from package.json and enforce stable version increments on main pushes.
- Document automatic reconciliation, claim conflicts and check-wide tipping for v0.6.
- Limit planned v0.6 claims to whole quantities and defer splitting a single item among diners.
- Recognize percentage-labeled tax rows and use the printed amount.
- Review items and charges together and support printed subtotals that include service.
- Accept .4 and .40 as 40 cents in receipt amounts.

## 0.5.0 scan compatibility
- Handle empty database acknowledgements after successful recognition so reviewers receive the extracted check.
- Accept padded and progressive browser JPEGs and strip metadata before recognition.

## 0.5.0
- Report disabled scanning before uploading, trim photos locally and prefill clearly labeled USD charges for review.
- Add private photo review, manual USD item entry, owner-only corrections, reconciliation and guarded scan reservations.
- Record the 20-image GPT-4.1 mini comparison and include structured predictions in the review dashboard.
- Add an offline preflight and item-price scoring for an optional paid vision benchmark.
- Compare RapidOCR with Tesseract and plan restricted owner-funded recognition for invited groups.
- Document receipt and allocation rules and add an OCR review dashboard with reproducible sample checks.
- Remove the separate Unconfirm date button from Overview. Reopening remains available in Dates.

## 0.4.2
- Separate suggestions, voting and confirmed screens for both tools. Preserve ballots on reopening and check the shared stage before every poll write.

## 0.4.1
- Join from Home by pasting an invitation link. Reuse the participant identity saved in this installation.
- Show the leading date or all tied dates and a count of distinct voters in the same green panel as Places.

## 0.4.0
- Add restaurant suggestions, autosaved partial rankings, instant-runoff rounds and ties.
- Allow restaurant confirmation independently of voting and date selection.

- Compact shared date cards, constrain mobile date inputs and allow unconfirming without losing votes.
## 0.3.1
- Add Refresh app to request a fresh copy of Forkcast while retaining saved meals and participant identities.

## 0.3.0
- Add shared date proposals and participant votes with visible save feedback, tied leaders, voter details and manual confirmation.
- Preserve the active tab on refresh and cover simultaneous writes, offline retries and six mobile sessions.

## 0.2.1
- Archive hosted SQL migrations and add disposable local Supabase configuration.
- Add database assertions, bounded API smoke tests and six-session Playwright scenario.
- Gate Pages deployment on automated tests. Hosted smoke passed after deployment to main (run #40).
- Document testing and definition of done.

## 0.2.0
- Shared event creation, joining, manual details, participants, refresh, sharing and closure.
- Server-side token hashes, version checks, rate caps and hourly cleanup.
- Local prototype remains accessible separately; collaborative votes and receipt features are deferred.

## 0.1.1
- Compact date voting rows with readable weekday/date labels and a separate date confirmation selector.
- Separate restaurant confirmation from suggestion removal; explicit Remove actions require confirmation.
- Existing local meal data remains compatible.

## 0.1.0
- Initial local-only mobile prototype.
