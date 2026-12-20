create schema if not exists forkcast_private;
revoke all on schema forkcast_private from public, anon, authenticated;
create table forkcast_private.events (
 id uuid primary key default gen_random_uuid(),
 access_hash bytea not null unique,
 name text not null check (char_length(name) between 1 and 80),
 confirmed_date date,
 confirmed_restaurant text check (char_length(confirmed_restaurant) <= 100),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '30 days'),
 version integer not null default 1
);
create table forkcast_private.participants (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references forkcast_private.events(id) on delete cascade,
 token_hash bytea not null unique,
 display_name text not null check (char_length(display_name) between 1 and 60),
 created_at timestamptz not null default now()
);
create index participants_event_idx on forkcast_private.participants(event_id);
create index events_expiry_idx on forkcast_private.events(expires_at);
alter table forkcast_private.events enable row level security;
alter table forkcast_private.participants enable row level security;
revoke all on all tables in schema forkcast_private from public, anon, authenticated;
