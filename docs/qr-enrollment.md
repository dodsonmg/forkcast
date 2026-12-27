# Proposal for [QR enrollment](https://github.com/dodsonmg/forkcast/issues/12)

Start with Guest invitations only. A QR code makes an in-person handoff easier but anyone who photographs it can race the intended recipient. Keep Trusted invitations private and retain verified device approval for owners.

1. In Manage Forkcast, offer Show QR when the owner has the original [private link](../ACCESS.md). Generate it locally from that same URL. Never send it to a QR service, log it or save it for redisplay. Hide on backgrounding or dismissal. Explain that hiding does not cancel the link.
2. Display the invitation deadline and Cancel beside the code. Keep the existing 24-hour deadline, pending limit and cancellation rules. Recommend immediate cancellation if the recipient cannot complete setup in person.
3. The phone camera opens the existing confirmation screen. Opening or previewing must consume nothing. Explain browser storage and offer the existing paste flow for a Home Screen installation before acceptance.
4. Explicit acceptance uses the same atomic redemption as the copied link. Confirm the outcome in owner history and check permission without uploading a photo. If the wrong device won, revoke it and issue a new invitation.

Before shipping, decode a generated sample offline and compare the exact URL. Race code and link in two browsers and verify one grant and one history entry. Test cancellation, expiry, replay, issuer revocation, browser versus installed app storage and manual fallback. Check network traces for token disclosure to third parties.
