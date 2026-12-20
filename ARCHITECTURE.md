# Architecture

React + TypeScript + Vite, deployed via GitHub Pages. Prototype state is device-local. Supabase is planned for server-enforced event and participant capabilities; no admin secrets in client. Receipt images remain local. Monetary logic will use integer cents. See SPEC.md. No backend is connected in v0.1.

## v0.2 backend
Private schema `forkcast_private`, service-role-only invoker RPCs `forkcast_event` and `forkcast_limit`, Edge Function `meal` with custom capability authentication. 256-bit random client tokens are stored as SHA-256 digests in database. Invitation token in URL fragment, participant token device-local. Versioned updates reject stale edits. Hourly pg_cron cleanup. Global per-minute request caps (not per-IP; potential denial-of-service remains). Migrations: 20261220204755 forkcast_private_event_foundation; 20261220211406 forkcast_event_api; 20261220211421 forkcast_expiry_and_limits. Only GitHub Pages origin allowed by browser CORS; this is not an authentication boundary. No shared polling or receipt support in this increment. Clearing local browser storage loses identity.
