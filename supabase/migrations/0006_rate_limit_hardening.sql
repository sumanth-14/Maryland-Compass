-- Same function as 0004 with a pinned search_path (Supabase's security linter asks for this),
-- plus an index so the opportunistic cleanup delete does not scan the whole table.
create or replace function rate_limit_hit(p_key text, p_limit int, p_window_seconds int)
returns table (allowed boolean, retry_after_seconds int)
language plpgsql
set search_path = public
as $$
declare
  v_start timestamptz;
  v_count int;
begin
  v_start := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  insert into rate_limits as r (key, window_start, count)
  values (p_key, v_start, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning r.count into v_count;

  if random() < 0.01 then
    delete from rate_limits where window_start < now() - interval '2 days';
  end if;

  allowed := v_count <= p_limit;
  retry_after_seconds := greatest(
    1,
    ceil(extract(epoch from (v_start + make_interval(secs => p_window_seconds) - now())))
  )::int;
  return next;
end;
$$;

create index if not exists rate_limits_window_start_idx on rate_limits (window_start);

notify pgrst, 'reload schema';
