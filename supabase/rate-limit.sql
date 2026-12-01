-- Rate limiting for CampusOS. Run this once in the Supabase SQL Editor.
-- Safe to run more than once. Until it exists, the app uses a memory fallback.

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
