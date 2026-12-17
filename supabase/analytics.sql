-- CampusOS — anonymous product analytics
-- ---------------------------------------------------------------------------
-- Run this once in the Supabase SQL Editor on an existing project. The table
-- is written only by /api/analytics/event using the service-role key. RLS is
-- enabled with no client policies, and anon/authenticated have no privileges,
-- so the table cannot be read or written from the browser directly.
--
-- Events are anonymous: a random per-tab session id, event name, path, device
-- class, referring host, and an optional ambassador code. No email, name, IP
-- address, or workspace content is stored.
-- ---------------------------------------------------------------------------

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  name text not null,
  path text not null default '/',
  session_id text not null default 'anonymous',
  device text not null default 'desktop',
  referrer text,
  ref_code text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists analytics_events_name_created_idx
  on public.analytics_events (name, created_at desc);

create index if not exists analytics_events_created_idx
  on public.analytics_events (created_at desc);

create index if not exists analytics_events_ref_idx
  on public.analytics_events (ref_code)
  where ref_code is not null;

alter table public.analytics_events enable row level security;

revoke all on public.analytics_events from anon, authenticated;
grant select, insert on public.analytics_events to service_role;
grant usage, select on sequence public.analytics_events_id_seq to service_role;
