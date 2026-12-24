// ============================================================
// Server-only Supabase client using the service-role key.
// Used ONLY to sign and delete objects in the private trip-photos bucket,
// and only AFTER requireTripAccess() has approved the request.
// Never import this from client components; the key is deliberately NOT
// NEXT_PUBLIC_. Returns null when the key isn't configured.
// ============================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export function createSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
