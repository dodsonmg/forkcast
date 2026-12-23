# Scan administration · v0.8 development log

Scan administration shipped in v0.8.0. The scan check from 368c69a is included here. No separate v0.7.3 release.

## Foundation

Migration 20261223020000 extends existing browser grants. The owner is one person with potentially multiple devices. The credential is a bearer token stored in browser storage. Anyone with access to that storage or scripts on the same origin can act as that device. Use only trusted devices and trusted code across the Pages origin. No device fingerprinting. Revocation blocks future requests, but cannot cancel work already dispatched. Meal-specific legacy grants are independent and should be retired separately if outstanding.

For a new installation, bootstrap via the Supabase SQL editor. Get the approval ID directly from your own browser under Split → Scan access. Verify the device and all 64 characters. Never use a meal link, participant ID or the raw browser token. To recover, repeat on a fresh browser and immediately revoke lost devices. Replacement of a compromised device should include reviewing grants created while it was missing.

```sql
insert into forkcast_private.scan_devices(approval_id,label,kind,remaining,until_at)
values ('<approval digest>', 'My phone', 'owner', 0, 'infinity')
on conflict(approval_id) do update set kind='owner',label=excluded.label,
remaining=0,until_at='infinity' where not scan_devices.revoked;
```

Check that one row changed. A revoked device cannot be renewed. Existing unrevoked grants stay in place. No public first-user setup. Dashboard access never grants meal access. Private owner operations share the scan reservation lock. Disposable PostgreSQL passed the foundation assertions locally. CI also checks the Supabase scheduler.

## Device access

20261223020100 adds private single-use link digests. An owner can issue up to 20 pending links, each valid 15 minutes. Guest access lasts seven days or ten scans, whichever comes first. A new link can renew a guest. Trusted access continues until revoked. An owner must verify another owner device directly by digest. Revoking an issuer invalidates its pending links. Browser revocation blocks that credential, not the physical hardware. An unused link is a bearer credential. Share privately and cancel if exposed. No QR renderer is required.

## Dashboard and release checks

Manage Forkcast appears on Home after a server check with a saved browser credential. Reload Home after bootstrap. Refresh the dashboard to see changes. The server checks each operation. Day and month are rolling 24-hour and 31-day reserved cost totals including pending reservations, not provider invoices. Device counts start after migration. The environment switch overrides the dashboard pause. Pausing stops new reservations but cannot cancel in-flight work.

Before release verify main ancestry, apply 20261223020000 then 20261223020100 on the intended project, deploy the meal function with existing configuration, verify old client compatibility and bootstrap the owner before promoting Pages. Verify deployment and hosted smoke, then confirm mobile enrollment, revocation and access checks without paid scans. Keep the new server controls if reverting the frontend. Pause scans via the environment switch before any backend rollback.

## Release verification

The first CI run passed single-use link racing and database assertions but timed out on the dashboard pause control. Limit updates to the singleton control row and assert both API responses directly. The disposable PostgreSQL budget test races the last two requests at the 24-hour ceiling and also verifies the 31-day cap.
