// ============================================================
// Next.js Proxy — Route Protection (migrated from middleware.ts for Next 16)
// Owner: Yaksh
// ============================================================
// Protected routes: /(dashboard)/**, /admin/**
// Public routes:    /login, /signup, /share/**, /api/share/**
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { CookieOptions } from '@supabase/ssr'
import { safeRedirectPath } from '@/lib/utils/redirect'
import { publicOrigin } from '@/lib/utils/siteUrl'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh session — required for @supabase/ssr
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname, search, searchParams } = request.nextUrl
  // The proxy needs a full address; in development that is the request's own
  const redirect = (path: string) => NextResponse.redirect(new URL(path, publicOrigin() ?? request.url))

  // ── Redirect unauthenticated users to login ──────────────────
  const isProtectedRoute =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/trips') ||
    pathname.startsWith('/invite') ||
    pathname.startsWith('/discover') ||
    pathname.startsWith('/profile') ||
    pathname.startsWith('/admin')

  if (isProtectedRoute && !user) {
    return redirect(`/login?${new URLSearchParams({ redirectTo: pathname + search })}`)
  }

  // ── Redirect authenticated users away from auth pages ────────
  const isAuthRoute =
    pathname === '/login' || pathname === '/signup'

  if (isAuthRoute && user) {
    return redirect(safeRedirectPath(searchParams.get('redirectTo')))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all routes EXCEPT:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - public folder files
     * - /share/** (public itinerary view)
     * - /api/share/** (public share API)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|share|api/share|sw\\.js).*)',
  ],
}
