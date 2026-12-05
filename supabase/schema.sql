-- ============================================================================
-- Bible Nova AI — Persistent Download Counters Schema (Supabase / PostgreSQL)
-- ============================================================================
-- Run this script once in your Supabase SQL Editor.
-- Safe to re-run: ON CONFLICT DO NOTHING guarantees existing counts are never reset.

create table if not exists public.download_counters (
  id text primary key,
  counter_type text not null unique check (counter_type in ('apk', 'pwa')),
  initial_count integer not null,
  current_count integer not null,
  updated_at timestamptz not null default now()
);

-- Seed initial baselines only once (never resets on subsequent runs or deployments)
insert into public.download_counters (id, counter_type, initial_count, current_count)
values
  ('android-apk', 'apk', 1000, 1000),
  ('pwa-install', 'pwa', 0, 0)
on conflict (id) do nothing;

-- Enable Row-Level Security so client-side JS cannot mutate counters directly
alter table public.download_counters enable row level security;

-- Lock down direct mutations from public/anon roles; all writes go through the server API
revoke all on table public.download_counters from anon, authenticated;
grant select on table public.download_counters to service_role;
grant insert, update on table public.download_counters to service_role;

-- Atomic server-side increment function (+2 per valid download request)
create or replace function public.increment_download_counter(
  target_counter_type text,
  step_amount integer default 2
)
returns table (
  id text,
  counter_type text,
  initial_count integer,
  current_count integer,
  updated_at timestamptz
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_initial integer;
  v_id text;
begin
  if target_counter_type not in ('apk', 'pwa') then
    raise exception 'Invalid counter_type: %', target_counter_type;
  end if;

  if step_amount <> 2 then
    raise exception 'step_amount must be exactly 2';
  end if;

  -- Ensure row exists without resetting existing count
  if target_counter_type = 'apk' then
    v_id := 'android-apk';
    v_initial := 1000;
  else
    v_id := 'pwa-install';
    v_initial := 0;
  end if;

  insert into public.download_counters (id, counter_type, initial_count, current_count)
  values (v_id, target_counter_type, v_initial, v_initial)
  on conflict (counter_type) do nothing;

  return query
  update public.download_counters as dc
  set
    current_count = dc.current_count + step_amount,
    updated_at = now()
  where dc.counter_type = target_counter_type
  returning dc.id, dc.counter_type, dc.initial_count, dc.current_count, dc.updated_at;
end;
$$;

revoke all on function public.increment_download_counter(text, integer) from public, anon, authenticated;
grant execute on function public.increment_download_counter(text, integer) to service_role;
