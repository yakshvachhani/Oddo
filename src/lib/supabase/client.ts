'use client'

// ============================================================
// Supabase Browser Client
// Owner: Yaksh
// ============================================================
// Use this in Client Components and browser hooks.
// Uses @supabase/ssr createBrowserClient for proper cookie
// handling compatible with Next.js App Router.
// ============================================================

import { createBrowserClient } from '@supabase/ssr'

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
