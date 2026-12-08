-- ============================================================================
-- Bible Nova AI — Download Stats, Events & Public Latest Downloader Schema
-- ============================================================================
-- Run this script in your Supabase SQL Editor.
-- Safe to re-run: preserves existing counts and user records.

-- 1. Aggregated Download Counters
create table if not exists public.download_stats (
  id text primary key,
  total_downloads bigint not null default 0 check (total_downloads >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.download_stats (id, total_downloads)
values
  ('android-apk', 0),
  ('pwa-install', 0)
on conflict (id) do nothing;

-- 2. User Public Visibility Profiles (privacy-first: opt-in defaults to false)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 60),
  avatar_url text check (avatar_url is null or avatar_url ~* '^https://'),
  show_public_download_activity boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Individual Download Events Audit Table (deduplicated by request_id)
create table if not exists public.download_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  downloaded_at timestamptz not null default now(),
  platform text not null check (platform in ('android-apk', 'pwa')),
  is_public boolean not null default false,
  request_id text unique
);

create index if not exists idx_download_events_platform_downloaded_at
  on public.download_events (platform, downloaded_at desc);

-- 4. Safe Public Latest Downloader Snapshot (contains zero PII/emails/tokens)
create table if not exists public.public_latest_downloader (
  id text primary key check (id in ('android-apk', 'pwa')),
  is_anonymous boolean not null default true,
  display_name text not null default 'Anonymous Downloader',
  avatar_url text,
  downloaded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- Row-Level Security (RLS) Policies
-- ============================================================================
alter table public.download_stats enable row level security;
alter table public.profiles enable row level security;
alter table public.download_events enable row level security;
alter table public.public_latest_downloader enable row level security;

-- download_stats: public read-only, server-only mutations
drop policy if exists "Allow public read access to download_stats" on public.download_stats;
create policy "Allow public read access to download_stats"
  on public.download_stats
  for select
  to anon, authenticated
  using (true);

revoke insert, update, delete on table public.download_stats from public, anon, authenticated;
grant select on table public.download_stats to anon, authenticated;
grant select, insert, update on table public.download_stats to service_role;

-- profiles: strictly owner-only read/write; anon has zero direct table access
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke all on table public.profiles from public, anon;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update on table public.profiles to service_role;

-- download_events: locked down from public/client reads & writes (server service_role only)
revoke all on table public.download_events from public, anon, authenticated;
grant select, insert, update on table public.download_events to service_role;

-- public_latest_downloader: safe public read-only snapshot, server-only writes
drop policy if exists "Allow public read access to public_latest_downloader" on public.public_latest_downloader;
create policy "Allow public read access to public_latest_downloader"
  on public.public_latest_downloader
  for select
  to anon, authenticated
  using (true);

revoke insert, update, delete on table public.public_latest_downloader from public, anon, authenticated;
grant select on table public.public_latest_downloader to anon, authenticated;
grant select, insert, update on table public.public_latest_downloader to service_role;

-- ============================================================================
-- Atomic Server-Side RPC: Record Download Event + Increment Stats + Update Snapshot
-- ============================================================================
create or replace function public.record_download_event(
  p_platform text default 'android-apk',
  p_request_id text default null,
  p_user_id uuid default null,
  p_is_public boolean default false,
  p_display_name text default 'Anonymous Downloader',
  p_avatar_url text default null
)
returns table (
  total_downloads bigint,
  latest_is_anonymous boolean,
  latest_display_name text,
  latest_avatar_url text,
  latest_downloaded_at timestamptz,
  was_duplicate boolean
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_stats_id text;
  v_now timestamptz := now();
  v_inserted_id uuid;
  v_total bigint;
  v_safe_name text;
  v_safe_avatar text;
  v_is_anon boolean;
begin
  if p_platform not in ('android-apk', 'pwa') then
    raise exception 'Invalid download platform: %', p_platform;
  end if;

  v_stats_id := case when p_platform = 'android-apk' then 'android-apk' else 'pwa-install' end;

  insert into public.download_stats (id, total_downloads)
  values (v_stats_id, 0)
  on conflict (id) do nothing;

  -- Deduplicate repeated requests sharing the same request_id
  if p_request_id is not null and char_length(trim(p_request_id)) > 0 then
    insert into public.download_events (user_id, downloaded_at, platform, is_public, request_id)
    values (p_user_id, v_now, p_platform, p_is_public, trim(p_request_id))
    on conflict (request_id) do nothing
    returning id into v_inserted_id;

    if v_inserted_id is null then
      select ds.total_downloads into v_total
      from public.download_stats ds
      where ds.id = v_stats_id;

      return query
      select
        coalesce(v_total, 0),
        coalesce(pld.is_anonymous, true),
        coalesce(pld.display_name, 'Anonymous Downloader'),
        pld.avatar_url,
        coalesce(pld.downloaded_at, v_now),
        true
      from public.public_latest_downloader pld
      where pld.id = 'android-apk';

      if not found then
        return query select coalesce(v_total, 0), true, 'Anonymous Downloader'::text, null::text, v_now, true;
      end if;
      return;
    end if;
  else
    insert into public.download_events (user_id, downloaded_at, platform, is_public)
    values (p_user_id, v_now, p_platform, p_is_public);
  end if;

  -- Atomic single-statement increment
  update public.download_stats as ds
  set
    total_downloads = ds.total_downloads + 1,
    updated_at = v_now
  where ds.id = v_stats_id
  returning ds.total_downloads into v_total;

  -- Update public latest downloader snapshot for Android APK downloads
  if p_platform = 'android-apk' then
    v_is_anon := not coalesce(p_is_public, false) or p_user_id is null;
    if v_is_anon then
      v_safe_name := 'Anonymous Downloader';
      v_safe_avatar := null;
    else
      v_safe_name := left(coalesce(nullif(trim(p_display_name), ''), 'Bible Nova Reader'), 60);
      v_safe_avatar := case
        when p_avatar_url is not null and p_avatar_url ~* '^https://' then p_avatar_url
        else null
      end;
    end if;

    insert into public.public_latest_downloader (
      id, is_anonymous, display_name, avatar_url, downloaded_at, updated_at
    )
    values ('android-apk', v_is_anon, v_safe_name, v_safe_avatar, v_now, v_now)
    on conflict (id) do update
    set
      is_anonymous = excluded.is_anonymous,
      display_name = excluded.display_name,
      avatar_url = excluded.avatar_url,
      downloaded_at = excluded.downloaded_at,
      updated_at = excluded.updated_at;
  end if;

  return query
  select
    coalesce(v_total, 0),
    coalesce(pld.is_anonymous, true),
    coalesce(pld.display_name, 'Anonymous Downloader'),
    pld.avatar_url,
    coalesce(pld.downloaded_at, v_now),
    false
  from public.public_latest_downloader pld
  where pld.id = 'android-apk';

  if not found then
    return query select coalesce(v_total, 0), true, 'Anonymous Downloader'::text, null::text, v_now, false;
  end if;
end;
$$;

revoke all on function public.record_download_event(text, text, uuid, boolean, text, text)
  from public, anon, authenticated;
grant execute on function public.record_download_event(text, text, uuid, boolean, text, text)
  to service_role;

-- Keep legacy RPC compatibility if called externally
create or replace function public.increment_download_stats(
  target_id text default 'android-apk'
)
returns table (
  id text,
  total_downloads bigint,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security invoker
set search_path = public
as $$
begin
  if target_id not in ('android-apk', 'pwa-install') then
    raise exception 'Invalid download_stats id: %', target_id;
  end if;

  insert into public.download_stats (id, total_downloads)
  values (target_id, 0)
  on conflict (id) do nothing;

  return query
  update public.download_stats as ds
  set
    total_downloads = ds.total_downloads + 1,
    updated_at = now()
  where ds.id = target_id
  returning ds.id, ds.total_downloads, ds.created_at, ds.updated_at;
end;
$$;

revoke all on function public.increment_download_stats(text) from public, anon, authenticated;
grant execute on function public.increment_download_stats(text) to service_role;

-- ============================================================================
-- Enable Supabase Realtime on Public Read Tables
-- ============================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.download_stats;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.public_latest_downloader;
    exception when duplicate_object then null;
    end;
  end if;
end;
$$;
