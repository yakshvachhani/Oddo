// ============================================================
// POST /api/invites/[token]/decline — Decline trip collaboration invite
// Feature 7: Collaborative Trip Members
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireUser,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { inviteTokenParamSchema } from '@/lib/validation/collaboration.schema'

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { token: string } }) => {
    const { user } = await requireUser(request)

    const parsed = inviteTokenParamSchema.safeParse({ token: params.token })
    if (!parsed.success) {
      throw new ApiError(404, 'Invalid invite link.')
    }

    const invite = await prisma.tripInvite.findUnique({
      where: { token: parsed.data.token },
    })

    if (!invite || invite.status !== 'PENDING') {
      throw new ApiError(404, 'This invite is no longer valid.')
    }

    if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
      throw new ApiError(403, 'You can only decline invites sent to your email address.')
    }

    await prisma.tripInvite.update({
      where: { id: invite.id },
      data: { status: 'DECLINED' },
    })

    return apiSuccess({ message: 'Invite declined.' })
  }
)
