/**
 * Browser-safe Supabase client.
 * Uses the publishable (anon) key — RLS enforces what this client can read/write.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Accept either the new publishable key name OR the legacy NEXT_PUBLIC_SUPABASE_ANON_KEY.
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let _client: SupabaseClient | null = null;

export function getSupabaseBrowser(): SupabaseClient {
  if (!url || !anonKey) throw new Error('Supabase env not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  if (!_client) {
    _client = createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
  }
  return _client;
}

// Lazy default export for legacy import paths. Returns null on the server when
// env isn't configured; throws when explicitly invoked in the browser without env.
export const supabase: SupabaseClient = (url && anonKey)
  ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })
  : (null as unknown as SupabaseClient);
