# Scan administration

**Manage Forkcast** appears on Home only when the server recognizes the current browser as an owner. Use **Refresh** inside the dashboard to update the list. A meal link alone never provides paid scans or dashboard access.

## Invite or revoke

1. Give the device a recognizable name and choose **Guest** (7 days or 10 scans) or **Trusted** (until revoked). Choose **Create private link** and copy it before refreshing. The owner can keep 20 pending links. Cancel any exposed link immediately.
2. Opening the link leaves it pending. Within 24 hours of creation, the recipient chooses **Accept and enable scanning here** in the browser or app where they want to scan. No receipt is required. For a separate Home Screen installation, paste the original link in that app under **Home → Use a private scan link**. You can also use **Split → More options → Scan access** before publishing a check.
   Guest limits start at redemption. Pending invitations show the actual local expiry date and time. Links issued before the 24-hour migration retain their original deadlines.
3. Use **Check scan access** to verify permission without a paid scan. A fresh guest link can renew an unrevoked guest. Revoking a device blocks its browser credential and invalidates any pending invitations it issued. It cannot be renewed. This does not remove participation in meals.

To authorize another device you own, use **My other device** and enter its verified approval ID. This grants full owner control, including the ability to revoke your other devices. Only a different owner browser can revoke the current one from the dashboard. If all owner devices are lost, use the recovery procedure below.

## Labels and invitation history

Use **Rename** on a pending link or device. This changes only its private label. A pending link still works until its original deadline. Device access, scan credits and meal names stay the same.

**Invitation history** shows the last 31 days of accepted, canceled and expired unused links, with times in your local time zone. Pending links remain separate. The label at acceptance identifies the intended recipient. A forwarded link cannot prove who used it. Device renames leave the original entry intact. Scan counts cover requests reserved on that device from acceptance until its next accepted invitation. Remaining Guest credits reflect the current grant. Revocation and expiry leave the acceptance record visible. Earlier redemptions have no recorded time and cannot be reconstructed.

## Bootstrap and recovery

The owner is one person with potentially multiple devices. The credential is a bearer token stored in browser storage. Anyone with access to that storage or scripts on the same origin can act as that device. Use only trusted devices and trusted code across the Pages origin. No device fingerprinting. Revocation blocks future requests, but cannot cancel work already dispatched. Meal-specific legacy grants are independent and should be retired separately if outstanding.

For a new installation, bootstrap via the Supabase SQL editor. Get the approval ID directly from your own browser under Split → More options → Scan access. Verify the device and all 64 characters. Never use a meal link, participant ID or the raw browser token. To recover, repeat on a fresh browser and immediately revoke lost devices. Replacement of a compromised device should include reviewing grants created while it was missing.

```sql
insert into forkcast_private.scan_devices(approval_id,label,kind,remaining,until_at)
values ('<approval digest>', 'My phone', 'owner', 0, 'infinity')
on conflict(approval_id) do update set kind='owner',label=excluded.label,
remaining=0,until_at='infinity' where not scan_devices.revoked;
```

Check that one row changed. A revoked device cannot be renewed. Existing unrevoked grants stay in place. No public first-user setup. Dashboard access never grants meal access. Private owner operations share the scan reservation lock. Disposable PostgreSQL passed the foundation assertions locally. CI also checks the Supabase scheduler.

## Costs and provider configuration

The server reserves up to $0.01 per request. The global rolling caps are **$0.10 per 24 hours** and **$1 per 31 days**, including owner scans. The dashboard includes pending reservations and shows device usage over 31 days. These are application estimates. Verify actual charges and provider limits with the provider. Guest scan counts are separate from spending caps.

**Pause scanning** stops new reservations. In-flight scans may still count. The Supabase Edge Function also requires a restricted server-side FORKCAST_VISION_KEY secret and an approved FORKCAST_SCANS setting matching the model pricing in the [meal function](supabase/functions/meal/index.ts). Leave both unset in development. Disable the server switch for an emergency stop or before backend rollback. Resuming from the dashboard cannot override it.

Review key expiry independently of device approval. Rotate through Supabase secrets, verify the replacement before revoking the previous key and remove unused benchmark credentials. Never put keys in client configuration, repository files or messages. A permission check cannot verify provider billing or an unexpired key.

## Deployment record

Both management migrations and meal v14 shipped with v0.8.0. See [the migration mapping](docs/deployments.md#v080-production) before comparing local and hosted history. Do not repeat setup on ordinary frontend upgrades.
