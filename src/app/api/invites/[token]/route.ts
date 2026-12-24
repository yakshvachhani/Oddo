// ============================================================
// GET /api/invites/[token] — Preview an invite (login required).
// Tells the page what it is and whether the logged-in account may accept it.
// Never reveals the invited email address.
// ============================================================

import { NextRequest } from 'next/server'
import { withErrorHandler, apiSuccess, requireVerifiedIdentity } from '@/lib/auth/helpers'
import { findPendingInvite } from '@/lib/trips/inviteLookup'
import { enforceRateLimit, INVITE_RESPONSE_LIMIT } from '@/lib/rateLimit'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { token: string } }) => {
    const who = await requireVerifiedIdentity(request)
    await enforceRateLimit(who.userId, INVITE_RESPONSE_LIMIT)
    const invite = await findPendingInvite(params.token)
    return apiSuccess({
      tripTitle: invite.trip.title,
      invitedBy: invite.trip.user.fullName,
      role: invite.role === 'EDITOR' ? 'EDITOR' : 'VIEWER',
      expiresAt: invite.inviteExpiresAt!.toISOString(),
      emailVerified: who.emailVerified,
      emailMatches: Boolean(who.email && who.email === invite.email.toLowerCase()),
    })
  }
)
