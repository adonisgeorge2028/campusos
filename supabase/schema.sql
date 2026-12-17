-- CampusOS — starting Supabase schema
-- ---------------------------------------------------------------------------
-- This file is a reference schema for moving CampusOS from the local
-- repository to Supabase. It is not executed by the app automatically.
--
-- Mapping notes
--   * Row ids are text so they match the string ids used by the domain model.
--   * Nested collections (subtasks, modules, milestones, automation condition)
--     are stored as jsonb, matching the TypeScript shapes in src/types.
--   * Every row is owned by a user and protected by row level security.
--   * Dates are `date`; timestamps are `timestamptz`.
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Cloud workspace document
--
-- The app persists one validated AppData JSON document per user. This keeps
-- the browser and cloud shapes identical. The normalized tables below remain
-- available for reporting or a later migration.
-- ---------------------------------------------------------------------------
create table if not exists public.workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.workspaces enable row level security;

drop policy if exists "workspaces are self-owned" on public.workspaces;
create policy "workspaces are self-owned"
  on public.workspaces for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Global product configuration (pricing, flags, announcements, maintenance).
-- Read/written only through a server-side owner API using the service role.
-- ---------------------------------------------------------------------------
create table if not exists public.app_config (
  id text primary key default 'default',
  config jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_config enable row level security;
-- No client policies: the service role bypasses RLS, and the public app reads
-- a sanitized copy through /api/config.

-- ---------------------------------------------------------------------------
-- Contact and report submissions from the public About page.
-- Written only by the server-side reports API, never from the browser client.
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null
    check (kind in ('contact', 'bug', 'feature', 'feedback', 'other')),
  name text not null default '',
  email text not null default '',
  message text not null,
  page text not null default '',
  user_agent text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists reports_created_idx
  on public.reports (created_at desc);

alter table public.reports enable row level security;
-- No client policies: only the service role can read or write submissions.



-- ---------------------------------------------------------------------------
-- Profile / settings (one row per auth user)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  university text not null default '',
  major text not null default '',
  year text not null default '',
  appearance jsonb not null default '{
    "theme": "dark",
    "accent": "iris",
    "reducedMotion": false,
    "sidebarCollapsed": false
  }'::jsonb,
  -- `notifications` also stores device push subscriptions under
  -- `pushSubscriptions` when a user enables background alerts. That keeps the
  -- widget feature deployable without adding another table.
  notifications jsonb not null default '{
    "deadlineReminders": true,
    "automationAlerts": true,
    "weeklyDigest": false
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- ---------------------------------------------------------------------------
-- Subjects
-- ---------------------------------------------------------------------------
create table if not exists public.subjects (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  code text not null default '',
  faculty text not null default '',
  description text not null default '',
  color text not null default '#8b7cff',
  semester text not null default '',
  progress integer not null default 0 check (progress between 0 and 100),
  modules jsonb not null default '[]'::jsonb,
  syllabus text not null default '',
  created_at timestamptz not null default now()
);

alter table public.subjects enable row level security;

create index if not exists subjects_user_idx on public.subjects (user_id);

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text not null default '',
  status text not null default 'planning'
    check (status in ('planning', 'active', 'on_hold', 'completed')),
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'urgent')),
  start_date date,
  deadline date,
  progress integer not null default 0 check (progress between 0 and 100),
  milestones jsonb not null default '[]'::jsonb,
  notes text not null default '',
  color text not null default '#8b7cff',
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;

create index if not exists projects_user_idx on public.projects (user_id);

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------
create table if not exists public.tasks (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text not null default '',
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'todo'
    check (status in ('todo', 'in_progress', 'completed')),
  due_date date,
  category text not null default 'Assignment',
  subject_id text references public.subjects (id) on delete set null,
  project_id text references public.projects (id) on delete set null,
  subtasks jsonb not null default '[]'::jsonb,
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes >= 0),
  notes text not null default '',
  archived boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.tasks enable row level security;

create index if not exists tasks_user_idx on public.tasks (user_id);
create index if not exists tasks_due_idx on public.tasks (user_id, due_date);
create index if not exists tasks_subject_idx on public.tasks (subject_id);
create index if not exists tasks_project_idx on public.tasks (project_id);

-- ---------------------------------------------------------------------------
-- Notes
-- ---------------------------------------------------------------------------
create table if not exists public.notes (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled note',
  content text not null default '',
  subject_id text references public.subjects (id) on delete set null,
  project_id text references public.projects (id) on delete set null,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notes enable row level security;

create index if not exists notes_user_idx on public.notes (user_id);

-- ---------------------------------------------------------------------------
-- Resources
-- ---------------------------------------------------------------------------
create table if not exists public.resources (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  url text not null default '',
  type text not null default 'link'
    check (type in ('link', 'pdf', 'video', 'book', 'code', 'other')),
  description text not null default '',
  subject_id text references public.subjects (id) on delete set null,
  project_id text references public.projects (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.resources enable row level security;

create index if not exists resources_user_idx on public.resources (user_id);

-- ---------------------------------------------------------------------------
-- Calendar events
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  type text not null default 'event'
    check (type in ('class', 'exam', 'deadline', 'event', 'study')),
  date date not null,
  start_time text,
  end_time text,
  location text not null default '',
  description text not null default '',
  subject_id text references public.subjects (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;

create index if not exists events_user_date_idx on public.events (user_id, date);

-- ---------------------------------------------------------------------------
-- Automations + run history
-- ---------------------------------------------------------------------------
create table if not exists public.automations (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  enabled boolean not null default true,
  trigger text not null
    check (trigger in ('task_overdue', 'task_due_soon', 'exam_soon', 'project_all_tasks_done')),
  condition jsonb not null default '{"days": 2, "priority": "any", "subjectId": null}'::jsonb,
  action text not null default 'notify'
    check (action in ('notify', 'complete_project')),
  last_run_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.automations enable row level security;

create index if not exists automations_user_idx on public.automations (user_id);

create table if not exists public.automation_runs (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users (id) on delete cascade,
  automation_id text references public.automations (id) on delete cascade,
  automation_name text not null,
  status text not null check (status in ('success', 'skipped', 'error')),
  message text not null default '',
  created_at timestamptz not null default now()
);

alter table public.automation_runs enable row level security;

create index if not exists automation_runs_user_created_idx
  on public.automation_runs (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  body text not null default '',
  kind text not null default 'system' check (kind in ('automation', 'system')),
  read boolean not null default false,
  href text,
  dedupe_key text,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

-- Prevent duplicate foreground reminders across devices/sessions.
create unique index if not exists notifications_dedupe_idx
  on public.notifications (user_id, dedupe_key)
  where dedupe_key is not null;

-- ---------------------------------------------------------------------------
-- Row level security: every table is readable/writable only by its owner.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.notes enable row level security;
alter table public.resources enable row level security;
alter table public.events enable row level security;
alter table public.automations enable row level security;
alter table public.automation_runs enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "profiles are self-owned" on public.profiles;
create policy "profiles are self-owned"
  on public.profiles for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Child tables share the same owner pattern.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'subjects', 'projects', 'tasks', 'notes', 'resources', 'events',
    'automations', 'automation_runs', 'notifications'
  ]
  loop
    execute format(
      'drop policy if exists %I on public.%I',
      table_name || '_owner', table_name
    );
    execute format(
      'create policy %I on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      table_name || '_owner', table_name
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- New user bootstrap: create an empty profile when an auth user signs up.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- updated_at maintenance for notes / profiles
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists notes_touch_updated_at on public.notes;
create trigger notes_touch_updated_at
  before update on public.notes
  for each row execute function public.touch_updated_at();

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Explicit API grants
--
-- Projects created after the October 2025 permission change do not always
-- inherit the old default grants. Without these, PostgREST returns
-- "permission denied for table ..." even for the service role. RLS still
-- decides which rows each role can see.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public
  to anon, authenticated, service_role;

grant usage, select on all sequences in schema public
  to anon, authenticated, service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables
  to anon, authenticated, service_role;

alter default privileges in schema public
  grant usage, select on sequences
  to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Rate limiting
--
-- A single atomic counter used by the public report form and the private
-- console login. Keys are SHA-256 hashes, so raw IP addresses are never stored.
-- Only the service role can call the function or touch the table.
-- ---------------------------------------------------------------------------
create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 0,
  reset_at timestamptz not null
);

alter table public.rate_limits enable row level security;

grant select, insert, update, delete on public.rate_limits to service_role;
revoke all on public.rate_limits from anon, authenticated;

create or replace function public.consume_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, retry_after integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  rec public.rate_limits%rowtype;
  now_ts timestamptz := clock_timestamp();
begin
  insert into public.rate_limits as rl (key, count, reset_at)
  values (p_key, 1, now_ts + make_interval(secs => greatest(1, p_window_seconds)))
  on conflict (key) do update
    set count = case when rl.reset_at <= now_ts then 1 else rl.count + 1 end,
        reset_at = case when rl.reset_at <= now_ts
                        then now_ts + make_interval(secs => greatest(1, p_window_seconds))
                        else rl.reset_at end
  returning * into rec;

  return query
    select rec.count <= greatest(1, p_limit),
           greatest(1, ceil(extract(epoch from (rec.reset_at - now_ts))))::int;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
revoke all on function public.consume_rate_limit(text, integer, integer) from anon;
revoke all on function public.consume_rate_limit(text, integer, integer) from authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- Anonymous product analytics
--
-- Written only by /api/analytics/event with the service-role key. RLS is
-- enabled with no client policies, and anon/authenticated have no privileges.
-- See supabase/analytics.sql for the standalone migration.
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
