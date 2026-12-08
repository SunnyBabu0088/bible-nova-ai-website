import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

/**
 * Public Supabase browser client for Realtime subscriptions on `download_stats` /
 * `public_latest_downloader` and optional opt-in Google authentication.
 * Uses ONLY the public anon/publishable key (`VITE_SUPABASE_ANON_KEY`) — never a service-role key.
 */
export function getPublicSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;

  const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const anonKey = (
    import.meta.env.VITE_SUPABASE_ANON_KEY ??
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    ''
  ).trim();

  if (!url || !anonKey) return null;

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return cachedClient;
}

export function isSupabaseClientConfigured(): boolean {
  return getPublicSupabaseClient() !== null;
}
