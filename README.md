# Forkcast

Pick a dinner date, rank restaurants or split a check with friends. Open a link on your phone to join. No account or installation required.

**[Open Forkcast](https://dodsonmg.github.io/forkcast/)** · [What changed](CHANGELOG.md)

Already at the table? Choose **Split a check** to skip planning. Forkcast calculates each person's share. It doesn't collect payments or track who paid.

## How it works

| If you need to… | Start with |
| --- | --- |
| Find a night everyone can make | **Dates** for Yes, Maybe and No votes |
| Pick a restaurant | **Places** for ranked choices |
| Get a reservation count | **Overview** → **Yes** or **No** → **Save RSVP**. Include yourself in the party size. |
| Work out what you owe | **Split** to claim items and share dishes |

## Start or join

- Choose **Create meal** or **Split a check**, enter your display name and create the meal. Use **Edit meal details** on Overview to change the meal name, date or restaurant.
- Choose **Show QR code** in Overview, or tap the share icon in Split. Friends can scan the code with their phone camera and join by name. **Share meal** and **Copy link** work remotely. Share privately. Anyone with the code or link can join the meal. It does not grant receipt scanning.
- Open the invitation or paste it into **Join a meal** on Home. Safari and a Home Screen installation can use separate storage. Join from the one you plan to keep using.
- **Help** on Home shows how to use Forkcast in a browser or add it to your Home Screen, plan a meal and switch between meals. The **?** beside **Split a check** opens a six-panel example without changing your draft.

## Choose a date or restaurant

Enter known details on **Overview**, or suggest options in **Dates** and **Places**. **Start voting** changes the stage for everyone. Votes and rankings save automatically. Switching to **Results** changes only your view.

Dates rank by Yes, then Maybe. No votes count as responses but do not break ties. Places accepts partial rankings by dragging or using arrows, then uses instant runoff. Any participant can confirm a choice, reopen voting or reopen suggestions. A recommendation never confirms itself.

## Link a restaurant

In Overview or Places, type a restaurant name and city in the restaurant field. If search is enabled, pick a location from the suggestions or use your own wording. Selecting a result fills in the full restaurant name. Add a **Location label** like “Fairfax” to distinguish branches in rankings, results and directions. A second branch with the same name needs a distinct label. Places checks the Google place ID to prevent duplicate suggestions, even when two diners search with different spellings. Save or add the restaurant to share the label and directions. Editing the **Location label** keeps the map link. Editing the restaurant name removes it. Select a suggestion again to restore directions. Manual entry remains available.

With **Google Maps suggestions** checked, Forkcast sends your search to Google after three characters and a short pause. Uncheck it before typing for manual entry only. This preference is saved on your device. Avoid including personal information. Forkcast stores your label and the selected place ID with the meal. Google predictions are temporary. See [Google Maps terms](https://www.google.com/help/terms_maps/) and [Google privacy policy](https://policies.google.com/privacy).

## Split the check

1. One person chooses **Enter items manually** or scans a photo with approval. Check the items, discounts, charges and tip before publishing. Only the publisher can correct or replace the check under **View full receipt**.
2. Tap **+** to claim an available item for yourself or your household. Tap **−** to release it. For a shared dish, choose **Share items**, set equal portions and tap **Save splits**. Each person claims their own portions.
3. **Your total** stays visible as you scroll. **Your breakdown** includes that same total and opens automatically when everything is claimed. You can collapse it and keep editing. Releasing an item makes totals provisional again.
4. Compare **Group totals** with the check plus any extra tip.

See [receipt review and allocation](RECEIPTS.md) for examples and rounding rules.

## Scan access and privacy

Meal invitations do not grant paid scanning. Use **Split → More options → Scan access → Check scan access** to check permission without sending a photo. An owner can issue a private, single-use link through **Manage Forkcast** on Home. Open it in the target browser or paste it under **Use a private scan link**. Guest and Trusted scan links expire after 24 hours. See [access, spending and recovery](ACCESS.md).

Only an explicit scan sends the photo through Forkcast to OpenAI. Remove personal details first. Forkcast does not save the photo. Provider safety logs may retain it. Other participants see the published check, not the photo or private draft.

## Refresh, recovery and cleanup

Visible, idle meals check for changes every ten seconds. Updates also resume when you return to the app or reconnect. If updates pause, use **Retry sync** to check again. If your edits conflict with a newer version, **Reload meal** asks before discarding unsaved Overview changes. **Refresh app** reloads the application and can discard unfinished drafts. After an interrupted create or join, Forkcast checks for a successful save. Retry on the same form if necessary.

Home remembers meals in this browser. Clearing site data loses local access and approvals. Shared meals expire 30 days after the confirmed date or, without a date, 30 days after creation. **Close and delete meal** removes the meal for everyone.

## Run your own installation

You can host Forkcast with GitHub Pages and your own Supabase project. Manual checks work without an AI key. For optional receipt scanning, use a restricted OpenAI key stored only in Supabase Edge Function secrets.

1. In your fork, run `npm run setup` to review your GitHub, Supabase and hosting targets and generate the installation steps.
2. Follow the printed commands. After publishing, run `npm run verify:site` to check the deployment and a temporary two-person split.
3. If you want scanning, register your owner browser, review spending limits and enable the provider in Supabase.

[Follow the setup guide](docs/self-hosting.md) for the exact files, commands, secret names and verification steps.

## For contributors

Forkcast uses React, TypeScript, Vite and Supabase. Follow the [local setup and regression tests](TESTING.md) before running the app. Local development uses disposable Supabase on loopback.

[Architecture](ARCHITECTURE.md) · [Specification](SPEC.md) · [Roadmap](ROADMAP.md) · [Receipt fixtures](tests/receipts/README.md)

## License

Forkcast’s original code and documentation are available under the [MIT License](LICENSE). The adapted CORD receipt images and labels retain their [CC BY 4.0 license and attribution](tests/receipts/README.md#credits-and-license). Third-party dependencies retain their respective licenses. See [QR code notices](public/qr-notices.txt).
