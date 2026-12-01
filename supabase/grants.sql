-- Explicit table grants for Supabase projects created after the October 2025
-- API-permission change.
--
-- Why this is needed:
--   * New tables no longer always inherit the old default grants.
--   * PostgREST then returns "permission denied for table ..." (SQLSTATE 42501).
--   * RLS still controls which rows anon/authenticated can see.
--
-- Run this in the Supabase SQL Editor if `npm run verify:supabase` reports
-- "permission denied". It is safe to run more than once.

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
