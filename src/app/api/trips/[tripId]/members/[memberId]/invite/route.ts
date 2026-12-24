// ============================================================
// POST /api/trips/[tripId]/members/[memberId]/invite
// Issue a fresh copyable invite link for a pending member (owner only).
// Replaces any earlier link for that person (which stops working).
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { newInvite } from '@/lib/trips/invites'
import { enforceRateLimit, INVITE_CREATE_LIMIT } from '@/lib/rateLimit'

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string; memberId: string } }) => {
    const { userId } = await requireTripAccess(request, params.tripId, 'owner')
    await enforceRateLimit(userId, INVITE_CREATE_LIMIT)

    const member = await prisma.tripMember.findFirst({
      where: { id: params.memberId, tripId: params.tripId, status: { not: 'REMOVED' } },
    })
    if (!member) throw new ApiError(404, 'Member not found.')
    if (member.status === 'ACCEPTED') throw new ApiError(409, 'That person has already joined.')

    const invite = newInvite()
    await prisma.tripMember.update({
      where: { id: member.id },
      data: { inviteTokenHash: invite.hash, inviteExpiresAt: invite.expiresAt, invitedById: userId },
    })
    return apiSuccess({
      invite: { memberId: member.id, path: invite.path, expiresAt: invite.expiresAt.toISOString() },
    })
  }
)
