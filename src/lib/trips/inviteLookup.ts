// Shared by the invite preview / accept / decline routes.
import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/auth/helpers'
import { hashInviteToken } from '@/lib/trips/invites'

/** Find a still-pending invite by raw token. Unknown / used / revoked → 404, expired → 410. */
export async function findPendingInvite(token: string) {
  const invite = await prisma.tripMember.findUnique({
    where: { inviteTokenHash: hashInviteToken(token) },
    include: { trip: { select: { id: true, title: true, userId: true, user: { select: { fullName: true } } } } },
  })
  if (!invite || invite.status !== 'PENDING') {
    throw new ApiError(404, 'This invite link is not valid any more.')
  }
  if (!invite.inviteExpiresAt || invite.inviteExpiresAt.getTime() < Date.now()) {
    throw new ApiError(410, 'This invite has expired. Ask the trip owner for a new link.')
  }
  return invite
}

export function assertInviteeIdentity(
  invite: { email: string },
  who: { email: string | null; emailVerified: boolean }
) {
  if (!who.email || !who.emailVerified) {
    throw new ApiError(403, 'Please verify your email address before accepting an invite.')
  }
  if (who.email !== invite.email.toLowerCase()) {
    throw new ApiError(
      403,
      'This invite was sent to a different email address. Log in with the account it was sent to.'
    )
  }
}
