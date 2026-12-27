// ============================================================
// Auth / Authorization Helpers
// Owner: Yaksh
// ============================================================
// All Route Handlers MUST use these helpers.
// Never trust userId from the request body.
// Always derive userId from the validated Supabase session.
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import type { UserProfile } from '@/types'
import { notifyTripChanged, scopeForPath } from '@/lib/realtime/notify'

// ─── Custom Error Classes ─────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    /** Extra response headers, e.g. Retry-After on 429 */
    public headers?: Record<string, string>
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/** X-Error-Code sent with the 403 below, so the browser can show the "suspended" page */
export const ACCOUNT_SUSPENDED = 'ACCOUNT_SUSPENDED'

// ─── Temporary Diagnostic Helpers ─────────────────────────────

function supabaseProjectRefFromUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null
  try {
    const { hostname } = new URL(rawUrl)
    const match = hostname.match(/^([^.]+)\.supabase\.co$/i)
    if (!match) return null
    const ref = match[1]
    return ref.toLowerCase() === 'db' || ref.toLowerCase() === 'pooler' ? null : ref
  } catch {
    return null
  }
}

function databaseProjectRefFromUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null
  try {
    const parsed = new URL(rawUrl)
    const directMatch = parsed.hostname.match(/^db\.([^.]+)\.supabase\.co$/i)
    if (directMatch) return directMatch[1]

    if (
      parsed.hostname.toLowerCase().endsWith('.pooler.supabase.com') ||
      parsed.hostname.toLowerCase().endsWith('.pooler.supabase.co')
    ) {
      const dot = parsed.username.indexOf('.')
      if (dot > 0 && dot < parsed.username.length - 1) {
        return decodeURIComponent(parsed.username.slice(dot + 1))
      }
    }
    return null
  } catch {
    return null
  }
}

function projectRefContext() {
  const supabaseProjectRef = supabaseProjectRefFromUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const databaseProjectRef = databaseProjectRefFromUrl(process.env.DATABASE_URL)
  return {
    supabaseProjectRef,
    databaseProjectRef,
    projectRefsMatch:
      supabaseProjectRef !== null &&
      databaseProjectRef !== null &&
      supabaseProjectRef === databaseProjectRef,
  }
}

// ─── Core Auth Helper ─────────────────────────────────────────

/**
 * Validates the Supabase session from cookies.
 * Returns the authenticated userId (UUID string).
 *
 * Throws ApiError(401) if:
 *   - No session cookie present
 *   - Session is expired or invalid
 * Throws ApiError(403) if an admin suspended the account (read from the
 * database every time, so it applies from the very next request).
 *
 * Usage in Route Handlers:
 *   const { userId } = await requireAuth(request)
 */
export async function requireAuth(
  _request: NextRequest
): Promise<{ userId: string }> {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new ApiError(401, 'Authentication required. Please log in.')
  }

  // Ensure the authenticated Supabase user has a corresponding row in Prisma `users`
  const find = () => prisma.user.findUnique({ where: { id: user.id }, select: { suspendedAt: true } })
  let row = await find()
  if (!row) {
    const email = user.email ?? `${user.id}@placeholder.local`
    try {
      row = await prisma.user.create({
        data: {
          id: user.id,
          email,
          fullName:
            (user.user_metadata?.full_name as string | undefined) ??
            (user.user_metadata?.name as string | undefined) ??
            user.email?.split('@')[0] ??
            'Traveler',
          avatarUrl: (user.user_metadata?.avatar_url as string | undefined) ?? null,
        },
        select: { suspendedAt: true },
      })
    } catch (createError: unknown) {
      const isKnown = createError instanceof Prisma.PrismaClientKnownRequestError
      const errorCode = isKnown
        ? createError.code
        : (createError as { code?: unknown } | null)?.code
      const errorMeta = isKnown
        ? createError.meta
        : (createError as { meta?: unknown } | null)?.meta

      if (errorCode === 'P2002') {
        // Parallel first-sign-in requests can race to create the same row
        row = await find()
        if (!row) {
          const existingByEmail = await prisma.user.findFirst({
            where: { email: { equals: email, mode: 'insensitive' } },
            select: { id: true },
          })
          console.error('[requireAuth] Failed to create user row (P2002)', {
            code: errorCode,
            meta: errorMeta ?? null,
            authUserId: user.id,
            emailUserId: existingByEmail?.id ?? null,
            ...projectRefContext(),
          })
          throw new ApiError(409, 'This email is already used by another account. Please contact support.')
        }
      } else {
        console.error('[requireAuth] Unexpected error creating user row', {
          code: typeof errorCode === 'string' ? errorCode : null,
          meta: errorMeta ?? null,
          authUserId: user.id,
          ...projectRefContext(),
        })
        throw createError
      }
    }
  }
  if (row.suspendedAt) {
    throw new ApiError(403, 'This account is suspended.', { 'X-Error-Code': ACCOUNT_SUSPENDED })
  }

  return { userId: user.id }
}

/**
 * Like requireAuth, but also fetches the full user profile from
 * the Prisma `users` table and returns it.
 *
 * Throws ApiError(401) if unauthenticated.
 * Throws ApiError(404) if user profile doesn't exist in DB.
 */
export async function requireUser(
  request: NextRequest
): Promise<{ userId: string; user: UserProfile }> {
  const { userId } = await requireAuth(request)

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
  })

  if (!dbUser) {
    throw new ApiError(404, 'User profile not found.')
  }

  const user: UserProfile = {
    id: dbUser.id,
    email: dbUser.email,
    fullName: dbUser.fullName,
    avatarUrl: dbUser.avatarUrl,
    bio: dbUser.bio,
    preferredCurrency: dbUser.preferredCurrency as UserProfile['preferredCurrency'],
    isAdmin: dbUser.isAdmin,
    createdAt: dbUser.createdAt.toISOString(),
  }

  return { userId, user }
}

/**
 * Like requireAuth, but also returns the session's email and whether Supabase
 * has verified it. Used by invite acceptance. The email comes from the session
 * (authoritative), not from the app's users table.
 */
export async function requireVerifiedIdentity(
  request: NextRequest
): Promise<{ userId: string; email: string | null; emailVerified: boolean }> {
  const { userId } = await requireAuth(request)
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return {
    userId,
    email: user?.email?.toLowerCase() ?? null,
    emailVerified: Boolean(user?.email_confirmed_at),
  }
}

/**
 * Verifies the user is an admin.
 *
 * Throws ApiError(401) if unauthenticated.
 * Throws ApiError(403) if not an admin.
 */
export async function requireAdmin(
  request: NextRequest
): Promise<{ userId: string }> {
  const { user, userId } = await requireUser(request)

  if (!user.isAdmin) {
    throw new ApiError(403, 'Admin access required.')
  }

  return { userId }
}

// ─── API Response Helpers ─────────────────────────────────────

/**
 * Wraps a Route Handler to catch ApiError and unknown errors,
 * returning the correct HTTP status and JSON envelope.
 *
 * Usage:
 *   export const GET = withErrorHandler(async (request, { params }) => {
 *     const { userId } = await requireAuth(request)
 *     ...
 *     return apiSuccess(data)
 *   })
 */
export function withErrorHandler<T = Record<string, string>>(
  handler: (request: NextRequest, context: { params: T }) => Promise<NextResponse>
) {
  return async (
    request: NextRequest,
    context: { params: Promise<T> }
  ): Promise<NextResponse> => {
    try {
      const resolvedParams = (context?.params ? await context.params : {}) as T
      const response = await handler(request, { params: resolvedParams })
      // Tell other members' open pages that something changed (contentless, best effort)
      const tripId = (resolvedParams as { tripId?: unknown } | undefined)?.tripId
      if (typeof tripId === 'string' && response.status < 400) {
        const scope = scopeForPath(new URL(request.url).pathname, request.method)
        if (scope) notifyTripChanged(tripId, scope)
      }
      return response
    } catch (error: any) {
      // Allow Next.js dynamic server usage error to propagate for proper dynamic route detection
      if (error?.digest === 'DYNAMIC_SERVER_USAGE' || error?.message?.includes('DYNAMIC_SERVER_USAGE')) {
        throw error
      }

      if (error instanceof ApiError) {
        return NextResponse.json(
          { data: null, error: error.message },
          { status: error.statusCode, headers: error.headers }
        )
      }

      console.error('[API Error]', error)
      return NextResponse.json(
        { data: null, error: 'An unexpected server error occurred.' },
        { status: 500 }
      )
    }
  }
}

/**
 * Returns a successful API response with the standard envelope.
 */
export function apiSuccess<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data, error: null }, { status })
}

/**
 * Returns an error API response with the standard envelope.
 */
export function apiError(message: string, status = 400): NextResponse {
  return NextResponse.json({ data: null, error: message }, { status })
}
