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

// ─── Orphaned Google Account Repair ────────────────────────────

type RepairOutcome =
  | { status: 'repaired'; oldUserId: string }
  | { status: 'already_present' }
  | { status: 'refused'; reason: string; oldUserIds: string[] }

async function tryRepairOrphanedGoogleUser(params: {
  authUserId: string
  email: string | undefined
  emailConfirmedAt: string | null | undefined
  provider: unknown
}): Promise<RepairOutcome> {
  const { authUserId, email, emailConfirmedAt, provider } = params

  // Only verified Google sign-ins may relink an orphaned users row
  if (provider !== 'google' || !email || !emailConfirmedAt) {
    const matches = email
      ? await prisma.user.findMany({
          where: { email: { equals: email, mode: 'insensitive' } },
          select: { id: true },
        })
      : []
    return {
      status: 'refused',
      reason: provider !== 'google' ? 'non_google_provider' : 'unconfirmed_email',
      oldUserIds: matches.map((m) => m.id),
    }
  }

  return prisma.$transaction(
    async (tx) => {
      // Serialize concurrent requests for the same email so parallel repairs stay safe
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${email.toLowerCase()})::bigint)`

      const current = await tx.user.findUnique({
        where: { id: authUserId },
        select: { id: true },
      })
      if (current) {
        return { status: 'already_present' } as const
      }

      const matches = await tx.user.findMany({
        where: { email: { equals: email, mode: 'insensitive' } },
        select: { id: true },
      })
      if (matches.length !== 1) {
        return {
          status: 'refused',
          reason: matches.length === 0 ? 'no_email_match' : 'multiple_email_matches',
          oldUserIds: matches.map((m) => m.id),
        } as const
      }

      const oldUserId = matches[0].id
      const authRows = await tx.$queryRaw<Array<{ exists: boolean }>>`
        SELECT EXISTS (
          SELECT 1 FROM auth.users WHERE id::text = ${oldUserId}
        ) AS "exists"
      `
      if (authRows[0]?.exists) {
        return {
          status: 'refused',
          reason: 'old_id_exists_in_auth',
          oldUserIds: [oldUserId],
        } as const
      }

      // Every FK to users.id has ON UPDATE CASCADE; also update columns without FKs
      await tx.user.update({
        where: { id: oldUserId },
        data: { id: authUserId },
      })
      await tx.travelNote.updateMany({ where: { userId: oldUserId }, data: { userId: authUserId } })
      await tx.travelDocument.updateMany({ where: { userId: oldUserId }, data: { userId: authUserId } })
      await tx.journalEntry.updateMany({ where: { userId: oldUserId }, data: { userId: authUserId } })
      await tx.tripMember.updateMany({ where: { invitedById: oldUserId }, data: { invitedById: authUserId } })

      return { status: 'repaired', oldUserId } as const
    },
    { maxWait: 10_000, timeout: 15_000 }
  )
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
      const errorCode =
        createError instanceof Prisma.PrismaClientKnownRequestError
          ? createError.code
          : (createError as { code?: unknown } | null)?.code

      if (errorCode === 'P2002') {
        // Parallel first-sign-in requests can race to create the same row
        row = await find()
        if (!row) {
          const outcome = await tryRepairOrphanedGoogleUser({
            authUserId: user.id,
            email: user.email,
            emailConfirmedAt: user.email_confirmed_at,
            provider: user.app_metadata?.provider,
          })
          if (outcome.status === 'repaired') {
            console.info('[requireAuth] Repaired orphaned user ID', {
              oldUserId: outcome.oldUserId,
              newAuthUserId: user.id,
            })
          }
          // Re-read the row afterwards so suspended accounts stay suspended
          row = await find()
          if (!row) {
            console.error('[requireAuth] User ID conflict could not be repaired', {
              reason: outcome.status === 'refused' ? outcome.reason : 'row_missing_after_repair',
              oldUserIds: outcome.status === 'refused' ? outcome.oldUserIds : [],
              newAuthUserId: user.id,
            })
            throw new ApiError(409, 'This email is already used by another account. Please contact support.')
          }
        }
      } else {
        console.error('[requireAuth] Unexpected error creating user row', {
          code: typeof errorCode === 'string' ? errorCode : null,
          authUserId: user.id,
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
