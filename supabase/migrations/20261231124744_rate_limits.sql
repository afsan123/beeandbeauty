-- Attempt counters shared by every server instance. Keys are hashed by the app,
-- so no address or email is stored.
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 1,
  expires_at timestamptz not null
);
alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.rate_limits to service_role;
create index rate_limits_expires_at_idx on public.rate_limits (expires_at);

-- Counts one attempt. Returns 0 when allowed, otherwise the seconds to wait.
create function public.take_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_row public.rate_limits%rowtype;
begin
  insert into public.rate_limits as r (key, window_start, hits, expires_at)
  values (p_key, now(), 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update set
    hits = case when r.expires_at <= now() then 1 else r.hits + 1 end,
    window_start = case when r.expires_at <= now() then now() else r.window_start end,
    expires_at = case when r.expires_at <= now() then excluded.expires_at else r.expires_at end
  returning * into v_row;

  delete from public.rate_limits where expires_at < now() - interval '1 day';

  if v_row.hits <= p_limit then
    return 0;
  end if;
  return greatest(1, ceil(extract(epoch from v_row.expires_at - now()))::integer);
end;
$$;
revoke all on function public.take_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_rate_limit(text, integer, integer) to service_role;
