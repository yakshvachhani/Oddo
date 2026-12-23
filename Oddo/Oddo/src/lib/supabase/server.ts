// ============================================================
// Supabase Server Client
// Owner: Yaksh
// ============================================================
// Use this in:
//   - Route Handlers (src/app/api/**)
//   - Server Components
//   - Server Actions
//   - middleware.ts
//
// Uses @supabase/ssr createServerClient which reads/writes
// cookies from the Next.js request context.
// ============================================================

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { CookieOptions } from '@supabase/ssr'

/**
 * Creates a Supabase server client that properly handles
 * cookie-based session management in Next.js App Router.
 *
 * Call inside Route Handlers and Server Components.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // setAll called from a Server Component — safe to ignore
          }
        },
      },
    }
  )
}

/**
 * Creates a Supabase server client with the Service Role Key.
 * Use ONLY for privileged server-side operations (e.g., admin tasks).
 * NEVER expose service role key to the browser.
 */
export function createSupabaseAdminClient() {
  const { createClient } = require('@supabase/supabase-js')
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}
