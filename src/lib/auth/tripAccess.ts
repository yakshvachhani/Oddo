// ============================================================
// Trip access control — the ONE place that decides who may do what on a trip.
// Every /api/trips/[tripId]/... route (and anything else taking a tripId)
// must call requireTripAccess(). Roles:
//   OWNER  — Trip.userId. Everything, incl. delete trip, members, public link.
//   EDITOR — accepted member. Read + change trip content.
//   VIEWER — accepted member. Read only (own notes/documents excepted).
// Pending, declined and removed members have NO access. Non-members get 404
// (indistinguishable from a trip that doesn't exist); members who lack the
// needed level get 403. Membership is read from the database on every call,
// so removing someone takes effect on their very next request.
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ApiError, requireAuth } from '@/lib/auth/helpers'

export type TripRole = 'OWNER' | 'EDITOR' | 'VIEWER'
/** view: any member · edit: owner/editor · owner: owner only */
export type TripAccessLevel = 'view' | 'edit' | 'owner'

export interface TripAccess {
  userId: string
  role: TripRole
  ownerId: string
}

export const canEdit = (role: TripRole) => role === 'OWNER' || role === 'EDITOR'

/** Role of `userId` on the trip, or null when they have no access (or the trip doesn't exist). */
export async function getTripRole(
  userId: string,
  tripId: string
): Promise<{ role: TripRole; ownerId: string } | null> {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: {
      userId: true,
      members: { where: { userId, status: 'ACCEPTED' }, select: { role: true }, take: 1 },
    },
  })
  if (!trip) return null
  if (trip.userId === userId) return { role: 'OWNER', ownerId: trip.userId }
  const member = trip.members[0]
  if (!member) return null
  return { role: member.role === 'EDITOR' ? 'EDITOR' : 'VIEWER', ownerId: trip.userId }
}

export async function requireTripAccess(
  request: NextRequest,
  tripId: string,
  level: TripAccessLevel
): Promise<TripAccess> {
  const { userId } = await requireAuth(request)
  const found = await getTripRole(userId, tripId)
  if (!found) throw new ApiError(404, 'Trip not found.')

  if (level === 'owner' && found.role !== 'OWNER') {
    throw new ApiError(403, 'Only the trip owner can do this.')
  }
  if (level === 'edit' && !canEdit(found.role)) {
    throw new ApiError(403, 'You have view-only access to this trip.')
  }
  return { userId, ...found }
}

/** Prisma `where` fragment: trips the user owns or has accepted membership in. */
export const accessibleTripsWhere = (userId: string) => ({
  OR: [{ userId }, { members: { some: { userId, status: 'ACCEPTED' } } }],
})
