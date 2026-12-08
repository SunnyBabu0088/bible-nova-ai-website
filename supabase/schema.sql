-- ============================================================================
-- Bible Nova AI — Persistent Download Stats & Events (Supabase / PostgreSQL)
-- ============================================================================
-- Formula for Android APK: total_downloads = baseline_count (6000) + (actual_downloads * 2)
-- Formula for PWA Installs: total_downloads = baseline_count (0) + actual_downloads
-- Safe to re-run: preserves existing actual_downloads and never resets counts.

create table if not exists public.download_stats (
  id text primary key,
  baseline_count bigint not null default 0 check (baseline_count >= 0),
  actual_downloads bigint not null default 0 check (actual_downloads >= 0),
  total_downloads bigint not null default 0 check (total_downloads >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.download_stats
  add column if not exists baseline_count bigint not null default 0,
  add column if not exists actual_downloads bigint not null default 0;

-- Download event log for persistent duplicate-request protection across cold starts
create table if not exists public.download_events (
  id bigint generated always as identity primary key,
  request_id text not null unique,
  counter_type text not null check (counter_type in ('apk', 'pwa')),
  created_at timestamptz not null default now()
);

-- Seed initial rows once without overwriting existing actual_downloads
insert into public.download_stats (id, baseline_count, actual_downloads, total_downloads)
values
  ('android-apk', 6000, 0, 6000),
  ('pwa-install', 0, 0, 0)
on conflict (id) do nothing;

-- Ensure android-apk baseline is 6000 while keeping any recorded actual_downloads intact
update public.download_stats
set
  baseline_count = 6000,
  total_downloads = 6000 + (actual_downloads * 2),
  updated_at = now()
where id = 'android-apk'
  and (baseline_count <> 6000 or total_downloads <> 6000 + (actual_downloads * 2));

-- Enable Row-Level Security (RLS)
alter table public.download_stats enable row level security;
alter table public.download_events enable row level security;

-- Allow public visitors (anon & authenticated) to read aggregate download counts only
drop policy if exists "Allow public read access to download_stats" on public.download_stats;
create policy "Allow public read access to download_stats"
  on public.download_stats
  for select
  to anon, authenticated
  using (true);

-- Prevent visitors from manually modifying download_stats or reading/writing download_events
revoke insert, update, delete on table public.download_stats from public, anon, authenticated;
grant select on table public.download_stats to anon, authenticated;
grant select, insert, update on table public.download_stats to service_role;

revoke all on table public.download_events from public, anon, authenticated;
grant select, insert on table public.download_events to service_role;

-- Atomic server-side event recording + weighted increment
create or replace function public.increment_download_stats(
  target_id text default 'android-apk',
  p_request_id text default null
)
returns table (
  id text,
  baseline_count bigint,
  actual_downloads bigint,
  total_downloads bigint,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_baseline bigint;
  v_multiplier integer;
  v_counter_type text;
  v_should_increment boolean := true;
begin
  if target_id = 'android-apk' then
    v_baseline := 6000;
    v_multiplier := 2;
    v_counter_type := 'apk';
  elsif target_id = 'pwa-install' then
    v_baseline := 0;
    v_multiplier := 1;
    v_counter_type := 'pwa';
  else
    raise exception 'Invalid download_stats id: %', target_id;
  end if;

  insert into public.download_stats (id, baseline_count, actual_downloads, total_downloads)
  values (target_id, v_baseline, 0, v_baseline)
  on conflict (id) do nothing;

  if p_request_id is not null and length(trim(p_request_id)) > 0 then
    insert into public.download_events (request_id, counter_type)
    values (trim(p_request_id), v_counter_type)
    on conflict (request_id) do nothing;

    if not found then
      v_should_increment := false;
    end if;
  end if;

  if v_should_increment then
    return query
    update public.download_stats as ds
    set
      baseline_count = v_baseline,
      actual_downloads = ds.actual_downloads + 1,
      total_downloads = v_baseline + ((ds.actual_downloads + 1) * v_multiplier),
      updated_at = now()
    where ds.id = target_id
    returning
      ds.id,
      ds.baseline_count,
      ds.actual_downloads,
      ds.total_downloads,
      ds.created_at,
      ds.updated_at;
  else
    return query
    select
      ds.id,
      ds.baseline_count,
      ds.actual_downloads,
      ds.total_downloads,
      ds.created_at,
      ds.updated_at
    from public.download_stats as ds
    where ds.id = target_id;
  end if;
end;
$$;

revoke all on function public.increment_download_stats(text, text) from public, anon, authenticated;
grant execute on function public.increment_download_stats(text, text) to service_role;

-- Enable Supabase Realtime updates on public.download_stats
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.download_stats;
    exception
      when duplicate_object then
        null;
    end;
  end if;
end;
$$;
