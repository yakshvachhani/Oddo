// ============================================================
// POST /api/invites/[token]/decline — Decline an invite (same identity rules).
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withErrorHandler, apiSuccess, requireVerifiedIdentity } from '@/lib/auth/helpers'
import { findPendingInvite, assertInviteeIdentity } from '@/lib/trips/inviteLookup'
import { enforceRateLimit, INVITE_RESPONSE_LIMIT } from '@/lib/rateLimit'

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { token: string } }) => {
    const who = await requireVerifiedIdentity(request)
    await enforceRateLimit(who.userId, INVITE_RESPONSE_LIMIT)
    const invite = await findPendingInvite(params.token)
    assertInviteeIdentity(invite, who)

    await prisma.tripMember.update({
      where: { id: invite.id },
      data: { status: 'REMOVED', removedAt: new Date(), inviteTokenHash: null, inviteExpiresAt: null },
    })
    return apiSuccess({ declined: true })
  }
)
