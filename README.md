# Forkcast

Mobile-first, account-free meal planning. Dates, Places and Split are independent.

## v0.9.1 • in development

On startup, Forkcast removes old local prototype meals and examples. Shared meals, names and device approvals are preserved.

Help lives on Home. Split keeps its own ? guide. Share meal and Copy link move behind the share icon once another person joins. Claim and release items anytime. Your breakdown shows your total and opens automatically when the check reconciles.

## v0.9.0 • released

If a create or join reply is interrupted, Forkcast checks once for the saved meal using the same participant identity. If that fails, retry from the same form before closing the tab. No scan is retried automatically.

## v0.8.0 • released

See [device administration](ACCESS.md) for setup and recovery.

Open Split → Scan access → Check scan access. This checks the current meal and browser without using a scan. A meal-specific approval may work here only. The server checks permissions again before scanning and enforces usage limits.

## v0.7.2 • released

Receipt actions span the form. Tip choices and walkthrough navigation use equal columns.

## v0.7.1 • released

Tap **How to split** beside the Split heading or **How to split a check** in Help. Follow two friends through a $12 pizza, $1 tax and $2.40 tip. No live check or scan is needed to read the guide.

When a receipt photo is ready, use **Trim**, **Change** or **Remove** below the preview. Only **Send to OpenAI and scan** sends the image for recognition.

Use **Copy link** next to **Share meal** on Overview or Split to copy an invitation without opening the share menu.

Help highlights the names of controls to look for in the app.

## v0.7.0 • released

Open Help for a four-step comic guide. Meal screens check for changes every ten seconds while visible and idle. Unsaved Overview edits retain their original version. In Places, drag a ranked name or use its arrows.

## v0.6.4 • released

Whole and Shared labels distinguish identical dishes. Your items lists your exact costs after item discounts, then deducts your share of any check discount to show the subtotal. Open Your breakdown for taxes, fees and tip.

## v0.6.3 • released

In Split, tap a number once to replace it or again to position the cursor. Optional charges and tips show a muted 0.00 by default. Clearing one resets it to zero. Required prices and totals still need an entry.

## v0.6.2 • released

Choose **Share items** under Available. Set a count for each dish and **Save splits** once. Set it back to 1 to undo. Release claimed shares before changing their split. For identical dishes, each split applies to one unit. Saving assigns no shares. Use + to claim and − to release.

See the [roadmap](ROADMAP.md) for next steps.
On Split, the green **Your items** section holds your claims. Use + in **Available** to claim another unit.
Half-glass pours count as whole servings. Check ambiguous quantities against the image before publishing.
**Group totals** adds diner shares and any unclaimed amount. The printed check and extra tip appear separately below the total.
After publishing, open **View full receipt** to correct or replace your check. **More options** includes Split evenly, refresh, expiry and meal deletion.
## v0.1 local preview
Run `npm install`, `npm test`, `npm run dev` or `npm run build`. Open the local URL. For deployment, set GitHub Pages source to GitHub Actions. Shared meals use Supabase. Browser storage contains meal credentials and cached snapshots. Clear via Close meal. Add to Home Screen via Safari; offline and icon compatibility are not yet verified.

See SPEC.md, ROADMAP.md, ARCHITECTURE.md and AGENTS.md.

### v0.1.1 interface refinement
Compact date voting rows; confirm dates below the poll. Restaurant confirmation and suggestion management are separate. Existing local data is preserved.

## v0.2 shared preview
Create or join a meal using a display name; share the fragment URL, refresh and edit details, or close the event for everyone. The old local prototype was retired in v0.9.1. Edge Function `meal` uses server-only service credentials and checks event and participant capabilities via restricted RPCs. Do not share participant tokens. Database migrations are registered in the hosted project; see ARCHITECTURE.md. No secret keys in the frontend.

## v0.2.1 testing
See [TESTING.md](TESTING.md) for the local database, API and browser test stack. Normal CI does not use hosted Supabase. Deployment requires all automated gates to pass.

Verified v0.2.1 on main in Actions #40 including Pages deployment and automatic hosted smoke. Pushes to feature/** run the local suite only.

## v0.3 collaborative dates
Open Dates to propose calendar days, vote Yes, Maybe or No, and expand See votes. Refresh meal retrieves other people's changes. Duplicate proposals share one card. Most Yes wins, with Maybe breaking ties. All positive tied leaders are highlighted. Anyone can confirm any eligible option or enter a date directly on Overview. Dates use the existing UTC window of 29 days back through 730 days ahead.

Use the [local setup and acceptance checklist](TESTING.md) for development. The default API targets production. Use the local override for acceptance testing.

## v0.3.1
Use **Refresh app** beside the version to request a fresh copy of Forkcast. Save pending edits first. Reopen your meal from Home after the reload. **Refresh meal** only updates the current meal.

Use **Dates** to reopen voting or suggestions. You can still edit the date on Overview. All votes remain. Clearing the date restores the original expiry of 30 days after creation. For an older meal, choose a replacement date directly to avoid immediate expiry.

## v0.4 • Places
Suggest a restaurant, then tap **＋ Rank** on as many choices as you like. Use the arrows to move favorites up and **−** to take one off your ballot. Each change saves automatically. Other participants can refresh their meal to see the updated count. Ordered ballots are shared without participant labels for counting. In small groups preferences may still be inferred.

**Results** shows the instant-runoff rounds and any tie. A recommendation never confirms a restaurant. Anyone can confirm or unconfirm from either view, or enter a restaurant on Overview without voting. **Manage suggestions** removes an option from everyone's rankings after confirmation. It leaves the separately confirmed restaurant intact.

## v0.4.1
Dates and Places share a green results panel. Dates counts each voter once across all dates and shows every tied leader. A confirmed date stays separate from the poll result.

On iPhone, long-press the invitation in Messages and choose Copy. Open Forkcast from the Home Screen, tap **Join a meal**, paste and continue. A saved meal reopens automatically. Otherwise enter your display name. Browser and Home Screen storage may be separate. Joining again in a different installation creates a separate participant and does not transfer votes.

## v0.4.2 • Shared stages
Dates and Places advance independently. Anyone can suggest options and then start voting for everyone. On the ballot, switch to Results to review counts and confirm any option. This switch only changes your view. Once confirmed, the group sees the choice with results collapsed. Reopen voting to clear the decision, or reopen suggestions from voting. Existing votes stay attached to their options. Refresh meal to see other people's changes.

Manual entry on Overview still skips polling. Clearing a manual choice with no options returns to suggestions. Unconfirming a date restores the original 30-day expiry, so change the date directly for older meals.

See the [receipt plan](RECEIPTS.md) for Split functionality and the [OCR review dashboard](tests/receipts/README.md) for sample checks.

The [review dashboard](tests/receipts/README.md#rapidocr-comparison) compares two local engines. Owner-funded recognition is planned and disabled.

An [optional vision benchmark](tests/receipts/README.md#optional-openai-comparison) runs separately from Forkcast and Supabase.

### v0.5.4
Open Split to review a local photo or enter USD items manually. Match the discounted subtotal and printed total, then confirm publication. Drafts survive meal tab changes but disappear on reload or exit. The first publisher controls corrections. Others refresh the meal to see the shared check. Trim headers and footers before scanning. The app checks for a grant before uploading and reports when scanning is disabled. Hosted scans require separate operator approval and are disabled by default. In v0.6, one participant will be able to claim whole items for several diners. Split evenly will remain a separate option for the whole check.

For private scan access, open Split → Scan access and send the approval ID privately to the operator. This ID works across meals in the same browser storage. Safari and Home Screen installations may require separate approvals. A participant ID still supports an individual meal grant.

The scanner accepts baseline and progressive canvas JPEGs up to 2048 pixels per side and removes embedded metadata before recognition.

A successful scan records usage before returning the draft. An empty acknowledgement from the settlement function is expected.

Receipt amounts accept a leading decimal point. For example, `.4` and `.40` both mean 40 cents.

Review items includes the scanned charges and editable totals. If the printed subtotal already includes service, enter both amounts as printed and check the service box. Published checks show the discounted item subtotal and the service charge separately.

For tax labels such as `TAX 6%`, Forkcast uses the printed dollar amount. Verify missing, conflicting or multiple tax amounts manually.

In the v0.6 plan, the receipt publisher sets one tip. Everyone can see their running total and edit their claims independently.

### Reviewing and replacing checks
Tap a receipt row to edit it. Check any unpriced extra against the original image. Remove it if the parent price already includes it. Correct check preserves the existing line IDs. Replace check starts a new draft with new IDs. Only the publisher can confirm replacement. The previous check remains available until that confirmation succeeds.

The [scan approval roadmap](ROADMAP.md#planned--scan-approval) describes future enrollment and owner controls. Current approvals use the browser ID under Split → Scan access.

Tap the box or its adjacent text to toggle a receipt option. The shaded confirmation row is required for scanned checks.

### v0.6.1 • released
Open Split on a published meal. Use + to cover whole units for yourself or your household and − to release one. Each change saves automatically. Your running total includes your share of the charges. Open Your breakdown to review the charges. A meal reconciles automatically when every unit is covered. The publisher sets the extra tip during review or via Correct check. Split evenly is a separate calculator on Home and Split that works without a receipt.

The six-diner browser test verifies each personal breakdown and all six group views against independently calculated amounts. See TESTING.md for the example.

v0.8 adds an owner-only Manage Forkcast panel on Home. Guest links enable 10 scans for up to 7 days. Trusted devices remain approved until revoked. Links expire after 15 minutes. Paste a link under Split → Scan access in a separate Home Screen browser. No scan approval is needed to participate manually.
