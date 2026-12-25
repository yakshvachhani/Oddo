// ============================================================
// POST /api/invites/[token]/accept
// Requires a logged-in account whose VERIFIED email matches the invite.
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withErrorHandler, apiSuccess, ApiError, requireVerifiedIdentity } from '@/lib/auth/helpers'
import { findPendingInvite, assertInviteeIdentity } from '@/lib/trips/inviteLookup'
import { hashInviteToken } from '@/lib/trips/invites'
import { enforceRateLimit, INVITE_RESPONSE_LIMIT } from '@/lib/rateLimit'
import { notifyTripChanged } from '@/lib/realtime/notify'

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { token: string } }) => {
    const who = await requireVerifiedIdentity(request)
    await enforceRateLimit(who.userId, INVITE_RESPONSE_LIMIT)
    const invite = await findPendingInvite(params.token)
    assertInviteeIdentity(invite, who)
    if (invite.trip.userId === who.userId) throw new ApiError(409, 'You already own this trip.')

    // Single-use: only one request can flip PENDING → ACCEPTED
    const { count } = await prisma.tripMember.updateMany({
      where: { id: invite.id, status: 'PENDING', inviteTokenHash: hashInviteToken(params.token) },
      data: {
        status: 'ACCEPTED',
        userId: who.userId,
        acceptedAt: new Date(),
        inviteTokenHash: null,
        inviteExpiresAt: null,
      },
    })
    if (count === 0) throw new ApiError(409, 'This invite was already used.')

    notifyTripChanged(invite.tripId, 'members')
    return apiSuccess({ tripId: invite.tripId, role: invite.role })
  }
)
