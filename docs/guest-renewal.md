# Proposal for [Guest renewal](https://github.com/dodsonmg/forkcast/issues/13)

Keep [fresh invitation renewal](../ACCESS.md) as the default. Automatic renewal would extend spending authority without a new owner decision. If operators need shorter visits, offer a per-invitation duration of 1 or 7 days and a scan allowance of 1–10. Keep the 24-hour redemption window independent.

- Show terms before issue and acceptance. Store them on the invitation with server constraints. Existing links retain their original terms. Configuration changes affect future invitations only.
- Require a new owner-issued link for every renewal. Show that acceptance replaces remaining time and credits, including when it shortens access. Start the new period at server redemption time. Never stack credits, reset usage history or lift installation spending caps.
- In one transaction lock the device and invitation, verify issuer and recipient status, consume once and record the new grant and outcome. Reject revoked devices and role changes. An expired, unrevoked Guest can accept again. Check current status at scan reservation even after successful preflight.
- Revocation must block future reservations and renewal. It cannot recall a request already dispatched. Browser credentials cannot identify a person who obtains another link on a new device.

Test both limits independently at the exact boundary, invalid terms, replacement with unused credits, duplicate redemption and simultaneous revocation. Verify rolling spending totals survive renewal, Trusted and Owner roles remain unchanged and manual entry works after expiry.
