# Changelog

[Deployment evidence and migration history](docs/deployments.md)

## 1.3.1

- See the restaurant, date and confirmed headcount first on Overview. Undecided dates and restaurants display TBD.
- Find your RSVP below the summary. After saving, use Change RSVP to edit it.

## 1.3.0

- RSVP on Overview and adjust your party size with minus and plus. See the reservation total and each participant’s reply independently of votes.
- Open Edit meal details to change the name, date or restaurant. Hiding the editor preserves your draft.

## 1.2.1

- Explain Google suggestions, duplicate locations, branch labels and manual entry in Home → Help.

## 1.2.0

- Add a neighborhood or street label to a linked restaurant so diners can distinguish branches when voting. Directions stay with each location.
- Share a meal by QR code in Overview or Split. Scan with a phone camera and join by name.

## 1.1.2

- Use one restaurant field in Overview and Places. Google Maps suggestions appear as you type and can be switched off on your device. Directions have their own line.
- Meals update automatically. Retry and reload controls appear when updates fail or edits conflict.

## 1.1.1

- Selecting a restaurant in Overview or Places fills in its full name. Places prevents a second suggestion for the same Google location, even with a different label.

## 1.1.0

- Find a restaurant in Overview or Places and share a Google Maps directions link with the meal. Manual entry is always available.
- Owners can enable or pause search and review usage. Forkcast limits Google Autocomplete requests across all meals.

## 1.0.0

- Release the account-free web app for planning dinners and splitting checks. Independent installations support manual entry without a scanning key.
- Keep CI running for documentation updates while reserving automatic Pages deployments for versioned releases.

## 0.9.9

- Accept private scan links on Home. Owners can rename pending links and devices and review invitation outcomes for 31 days.

## 0.9.8

- Add guided setup and a deployment check for independent installations. Correct the Home Screen scan invitation instructions.

## 0.9.7

- Require the public `FORKCAST_SITE` setting in GitHub Actions and Supabase for hosted installations. [Configure both before upgrading](docs/self-hosting.md). Development now uses local Supabase automatically.

## 0.9.6

- Remove the whole-check calculator from Home and Split. Diners can still share individual items equally.

## 0.9.5

- Give new Guest and Trusted scan invitations 24 hours for one redemption. Show the expiry date and time for pending links.

## 0.9.4

- Add illustrated Home Screen setup and meal switching to Home Help.

## 0.9.3

- Use the DTS and travel hedgehog holding a fork and knife for the browser and app icon.
- Align the date and restaurant suggestion buttons below their inputs.
- Collapse invitations on every Split screen and move scan access to More options. Manual entry stays available while Forkcast checks permission.

## 0.9.2

- Publish Forkcast under the MIT License and clarify the separate terms for third-party receipt fixtures.
- Reorganize the guides and document independent Supabase setup and optional scanning. App behavior is unchanged.

## 0.9.1 · 2026-12-23
- Retire Local meals & example tools. Remove the old prototype meals from each browser on startup.
- Keep item controls visible, show the personal total in the breakdown and open it when reconciled.
- Collapse invitations on multi-person checks. Keep general Help on Home and the split walkthrough in Split.

## 0.9.0
- Recover lost create and join replies with a read. Move keyboard focus to the new screen heading. Reject pasted scan URLs with embedded credentials.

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
- Distinguish claimed items from available items with separate labeled sections.
- Keep half-glass sizes in the description when the scan shows a separate count.
- Separate the printed check and tip from the column of diner shares. Add a rule above the group total.
- Simplify published checks with one personal total, receipt editing under View full receipt and meal controls under More options.
- Keep receipt inputs aligned when price guidance wraps below a field.

## 0.6.0
- Add whole-unit household claims, live provisional amounts, group totals and automatic reconciliation.
- Add a publisher-set extra tip, deterministic penny allocation and a standalone even split.

## 0.5.5
- Align receipt checkboxes beside their labels and distinguish the final review confirmation.

## 0.5.4
- Add revocable browser scan grants alongside single-meal grants.
- Show editable receipt summaries and field-specific feedback. Support confirmed publisher replacement.
- Recognize percentage-labeled tax rows and use the printed amount.
- Review items and charges together and support printed subtotals that include service.
- Accept .4 and .40 as 40 cents in receipt amounts.

## 0.5.0
- Handle empty database acknowledgements after successful recognition so reviewers receive the extracted check.
- Accept padded and progressive browser JPEGs and strip metadata before recognition.
- Report disabled scanning before uploading, trim photos locally and prefill clearly labeled USD charges for review.
- Add private photo review, manual USD item entry, publisher-only corrections, reconciliation and guarded scan reservations.
- Add a [receipt benchmark](tests/receipts/README.md) with frozen comparisons for three engines.
- Remove the separate Unconfirm date button from Overview. Reopening remains available in Dates.

## 0.4.2
- Separate suggestions, voting and confirmed screens for both tools. Preserve ballots on reopening and check the shared stage before every poll write.

## 0.4.1
- Join from Home by pasting an invitation link. Reuse the participant identity saved in this installation.
- Show the leading date or all tied dates and a count of distinct voters in the same green panel as Places.

## 0.4.0
- Add restaurant suggestions, autosaved partial rankings, instant-runoff rounds and ties.
- Allow restaurant confirmation independently of voting and date selection.

## 0.3.1
- Compact shared date cards, constrain mobile date inputs and allow unconfirming without losing votes.
- Add Refresh app to request a fresh copy of Forkcast while retaining saved meals and participant identities.

## 0.3.0
- Add shared date proposals and participant votes with visible save feedback, tied leaders, voter details and manual confirmation.
- Preserve the active tab on refresh and cover simultaneous writes, offline retries and six mobile sessions.

## 0.2.1
- Archive hosted SQL migrations and add disposable local Supabase configuration.
- Add database assertions, bounded API smoke tests and six-session Playwright scenario.
- Gate Pages deployment on automated tests. Run hosted smoke after deployment.

## 0.2.0
- Shared event creation, joining, manual details, participants, refresh, sharing and closure.
- Server-side token hashes, version checks, rate caps and hourly cleanup.

## 0.1.1
- Compact date voting rows with readable weekday/date labels and a separate date confirmation selector.
- Separate restaurant confirmation from suggestion removal; explicit Remove actions require confirmation.
- Existing local meal data remains compatible.

## 0.1.0
- Initial local-only mobile prototype.
