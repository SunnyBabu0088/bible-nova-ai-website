import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

/**
 * Public read-only Supabase browser client for Realtime subscriptions on `download_stats`.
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
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}
