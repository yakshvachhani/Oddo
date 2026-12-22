// ============================================================
// Auth / Authorization Helpers
// Owner: Yaksh
// ============================================================
// All Route Handlers MUST use these helpers.
// Never trust userId from the request body.
// Always derive userId from the validated Supabase session.
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import type { UserProfile } from '@/types'
import type { TripMemberRole } from '@/types/collaboration'

// ─── Custom Error Classes ─────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message)
    this.name = 'ApiError'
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
 * Verifies that the authenticated user owns the given trip.
 *
 * Throws ApiError(401) if unauthenticated.
 * Throws ApiError(404) if trip not found.
 * Throws ApiError(403) if user is not the trip owner.
 *
 * Usage:
 *   await requireTripOwnership(request, tripId)
 */
export async function requireTripOwnership(
  request: NextRequest,
  tripId: string
): Promise<{ userId: string }> {
  const { userId } = await requireAuth(request)

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: { userId: true },
  })

  if (!trip) {
    throw new ApiError(404, 'Trip not found.')
  }

  if (trip.userId !== userId) {
    throw new ApiError(403, 'You do not have permission to access this trip.')
  }

  return { userId }
}

const ROLE_RANK: Record<TripMemberRole, number> = {
  VIEWER: 1,
  EDITOR: 2,
  OWNER: 3,
}

/**
 * Verifies that the authenticated user can access a trip with at least
 * the required role (VIEWER | EDITOR | OWNER).
 *
 * Canonical owner (`Trip.userId === userId`) always has OWNER access.
 * Collaborators are checked via `TripMember`.
 */
export async function requireTripAccess(
  request: NextRequest,
  tripId: string,
  minRole: TripMemberRole = 'VIEWER'
): Promise<{ userId: string; role: TripMemberRole }> {
  const { userId } = await requireAuth(request)

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: {
      userId: true,
      members: {
        where: { userId },
        select: { role: true },
        take: 1,
      },
    },
  })

  if (!trip) {
    throw new ApiError(404, 'Trip not found.')
  }

  if (trip.userId === userId) {
    return { userId, role: 'OWNER' }
  }

  const membership = trip.members[0]
  if (!membership) {
    throw new ApiError(403, 'You do not have permission to access this trip.')
  }

  const memberRole = (membership.role as TripMemberRole) || 'VIEWER'
  if ((ROLE_RANK[memberRole] ?? 0) < ROLE_RANK[minRole]) {
    throw new ApiError(
      403,
      minRole === 'OWNER'
        ? 'Only the trip owner can perform this action.'
        : 'You need editor access to modify this trip.'
    )
  }

  return { userId, role: memberRole }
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
export function withErrorHandler<T = any>(
  handler: (request: NextRequest, context: { params: T }) => Promise<NextResponse>
) {
  return async (
    request: NextRequest,
    context?: { params?: T }
  ): Promise<NextResponse> => {
    try {
      return await handler(request, (context ?? { params: {} as T }) as { params: T })
    } catch (error: any) {
      // Allow Next.js dynamic server usage error to propagate for proper dynamic route detection
      if (error?.digest === 'DYNAMIC_SERVER_USAGE' || error?.message?.includes('DYNAMIC_SERVER_USAGE')) {
        throw error
      }

      if (error instanceof ApiError) {
        return NextResponse.json(
          { data: null, error: error.message },
          { status: error.statusCode }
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
