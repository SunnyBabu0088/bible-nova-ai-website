-- ============================================================================
-- Bible Nova AI — Actual Persistent Download Stats (Supabase / PostgreSQL)
-- ============================================================================
-- Tracks real initiated APK download events (starts at 0, +1 per valid download).
-- Safe to re-run: preserves existing total_downloads and never resets counts.

create table if not exists public.download_stats (
  id text primary key,
  total_downloads bigint not null default 0 check (total_downloads >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Seed initial records at 0 only if no record exists
insert into public.download_stats (id, total_downloads)
values
  ('android-apk', 0),
  ('pwa-install', 0)
on conflict (id) do nothing;

-- Enable Row-Level Security (RLS)
alter table public.download_stats enable row level security;

-- Allow public visitors (anon & authenticated) to read aggregate download counts only
drop policy if exists "Allow public read access to download_stats" on public.download_stats;
create policy "Allow public read access to download_stats"
  on public.download_stats
  for select
  to anon, authenticated
  using (true);

-- Prevent visitors from manually modifying or deleting counts
revoke insert, update, delete on table public.download_stats from public, anon, authenticated;
grant select on table public.download_stats to anon, authenticated;
grant select, insert, update on table public.download_stats to service_role;

-- Atomic server-side increment function (+1 per valid initiated download event)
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

  -- Ensure row exists at 0 without resetting an existing count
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
