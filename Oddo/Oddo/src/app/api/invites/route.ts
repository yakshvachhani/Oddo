// ============================================================
// GET /api/invites — List pending trip invites for current user
// Feature 7: Collaborative Trip Members
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireUser, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { buildInviteUrl } from '@/lib/utils/invite'
import type { TripInviteInfo, TripMemberRole } from '@/types/collaboration'

export const GET = withErrorHandler(async (request: NextRequest) => {
  const { user } = await requireUser(request)

  const invites = await prisma.tripInvite.findMany({
    where: {
      email: { equals: user.email, mode: 'insensitive' },
      status: 'PENDING',
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
    include: {
      invitedBy: { select: { id: true, fullName: true, email: true } },
      trip: {
        select: {
          id: true,
          title: true,
          startDate: true,
          endDate: true,
          coverImageUrl: true,
        },
      },
    },
  })

  const payload: TripInviteInfo[] = invites.map((inv) => ({
    id: inv.id,
    tripId: inv.tripId,
    email: inv.email,
    role: inv.role as Exclude<TripMemberRole, 'OWNER'>,
    status: inv.status as TripInviteInfo['status'],
    token: inv.token,
    inviteUrl: buildInviteUrl(inv.token),
    expiresAt: inv.expiresAt.toISOString(),
    createdAt: inv.createdAt.toISOString(),
    acceptedAt: inv.acceptedAt?.toISOString() ?? null,
    invitedBy: inv.invitedBy,
    trip: {
      id: inv.trip.id,
      title: inv.trip.title,
      startDate: inv.trip.startDate.toISOString().split('T')[0],
      endDate: inv.trip.endDate.toISOString().split('T')[0],
      coverImageUrl: inv.trip.coverImageUrl,
    },
  }))

  return apiSuccess({ invites: payload })
})
