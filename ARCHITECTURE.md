# Architecture

React, TypeScript and Vite on GitHub Pages. Supabase stores shared meals. Receipt photos stay local until a user explicitly sends one for authorized recognition. Monetary calculations use integer cents.

## Installation boundaries

[Site validation](supabase/functions/meal/site.mjs) derives a hosted endpoint from the public project reference. Vite embeds only that endpoint and the expected frontend origin. The app stops before mounting on an unexpected hosted origin. The function verifies the supplied project against its platform URL. Hosted smoke checks validate the same setting before sending a request and check the CORS response. Development, tests and disposable builds use the local gateway. See [installation](docs/self-hosting.md).

## Shared backend
Private schema `forkcast_private`, service-role-only invoker RPCs `forkcast_event` and `forkcast_limit`, Edge Function `meal` with custom capability authentication. 256-bit random client tokens are stored as SHA-256 digests in database. Invitation token in URL fragment, participant token device-local. Versioned updates reject stale edits. Hourly pg_cron cleanup. Global per-minute request caps (not per-IP; potential denial-of-service remains). Migrations: 20261220204755 forkcast_private_event_foundation; 20261220211406 forkcast_event_api; 20261220211421 forkcast_expiry_and_limits. Only the configured frontend origin is allowed by browser CORS; this is not an authentication boundary. Clearing local browser storage loses identity.

## Attendance

[Migration 20270101160000](supabase/migrations/20270101160000_attendance.sql) adds a nullable party size to each participant. The service-only `meal_with_attendance` RPC uses the authenticated, locked meal read to identify the caller. A reply changes only that participant’s count, leaving the meal version, votes and receipt alone. Snapshots include the count for every participant. Overview distinguishes no reply (null) from a decline (zero) and sums positive counts for reservations.

## Collaborative dates
Migration 20261220232550 adds private date_options and date_votes. The existing meal RPC authenticates both capabilities under the event row lock. A calendar day uniquely identifies an option within a meal. Composite foreign keys tie each vote to both the meal's option and one of its participants. Close and hourly expiry deletion cascade through both tables.

Proposals are idempotent. The vote upsert derives the voter from the participant capability. No row means unanswered. Responses carry participant IDs and choices so the client computes counts and leaders without a second query. No additional personal information is collected. Poll writes leave expiry and details version alone. The client queues writes in click order, displays acknowledged choices, and keeps the details draft at its original version until refresh or save. Date confirmation uses the existing versioned update and expiry rules. Timeouts can leave an uncertain result, so refresh or repeat the same choice. There is no realtime subscription.

## Places
The existing meal RPC checks event and participant capabilities and locks the meal. Suggestions have event-local unique names after case and whitespace normalization (30 options per event, 100 characters each). Each rank action validates unique option IDs against that meal before atomically replacing only the caller's positions. An empty list clears that ballot. The last accepted write for one identity wins. Composite foreign keys prevent cross-event references. Deleting a suggestion cascades its positions, preserving other preferences in order. Event deletion cascades both tables. Poll edits leave the meal version alone. Confirmation uses the normal versioned details update.

Responses include the caller's ordering and a sorted collection of nonempty ballots without participant IDs. The browser recomputes instant runoff from that snapshot. Exhausted ballots drop out of the denominator. A strict majority wins. A unique last place drops out, or a tied last group drops together only if its combined votes are below the next total. Otherwise report an unresolved elimination tie or an all-remaining tie. No suggestions or votes means no leader.

## Shared poll stages
Two voting flags on events control which actions are available. Confirmed details take precedence. Existing polls with votes start in voting, other open polls start in suggestions. The event lock serializes stage changes and poll writes. Stage changes check and increment the shared version. An outdated client cannot change suggestions during voting or change ballots during suggestions or confirmation. Visible, idle clients poll every ten seconds and on return to the foreground. Reconnecting triggers a read. Retry sync preserves drafts. Reload meal resolves conflicts and confirms before discarding dirty Overview fields. Results visibility is local.


## Shared checks and owner access

The frontend release does not deploy database migrations or Edge Functions. See [hosted versions and test records](docs/deployments.md#v080-production) for the two v0.8 migration timestamp mappings.

- The event RPC serializes claims against the receipt version and previous quantity. It scopes claims to the authenticated participant. A publisher can correct or replace the structured bill. [Allocation rules](RECEIPTS.md) use integer cents.
- The scan route checks meal membership and publisher rights, then authorizes the participant or browser. A preflight sends no photo. The reservation lock protects grant consumption and spending limits. Usage records survive meal deletion for budgeting.
- The access route checks a separate browser credential. The dashboard manages scanning independently of meal membership. Single-use invitation digests, issuer checks and revocation are enforced server-side. See [owner recovery](ACCESS.md).
- The browser keeps shared meal snapshots and credentials in forkcast.shared.v1, the preferred name in forkcast.displayName and the scan credential in forkcast.scan-device.v1. Same-origin scripts can read these values. Never log them. After an interrupted create or join response, the client attempts a read using the original credentials.

## Locations and sharing

For a linked restaurant the combined label is the confirmed name, optionally followed by ` · ` and a user-entered branch. It fits the existing 100-character field. Existing clients can display it as plain text. Rankings still reference option IDs. Google place IDs remain separate for duplicate prevention and directions. No additional Google request is made for a label.

The QR dialog renders the same fragment-based meal URL as Copy link using a bundled library. It makes no request to a QR service. Dismissing or hiding the code does not revoke a link already shared.
