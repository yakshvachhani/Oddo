// ============================================================
// GET  /api/trips/[tripId]/members — Roster (owner + non-removed members)
// POST /api/trips/[tripId]/members — Invite someone (owner only)
// ------------------------------------------------------------
// No email is sent. The response contains a one-time copyable invite link
// (`invite.path`); only the hash is stored. Nothing is granted until the
// invitee accepts it while logged in with a verified, matching email.
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { memberSchema } from '@/lib/validation/tripModules.schema'
import { getTripRoster } from '@/lib/trips/roster'
import { newInvite } from '@/lib/trips/invites'
import { enforceRateLimit, INVITE_CREATE_LIMIT } from '@/lib/rateLimit'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'view')
    return apiSuccess({ members: await getTripRoster(params.tripId) })
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { userId } = await requireTripAccess(request, params.tripId, 'owner')
    const data = await parseBody(request, memberSchema)
    await enforceRateLimit(userId, INVITE_CREATE_LIMIT)

    const roster = await getTripRoster(params.tripId, { includeFormer: true })
    if (roster[0].email === data.email) throw new ApiError(409, 'You already own this trip.')
    const existing = roster.find((m) => m.email === data.email && m.id !== 'owner')
    if (existing?.status === 'ACCEPTED') throw new ApiError(409, 'That person is already on this trip.')

    const invite = newInvite()
    const fields = {
      name: data.name?.trim() || null,
      role: data.role,
      status: 'PENDING',
      userId: null,
      invitedById: userId,
      inviteTokenHash: invite.hash,
      inviteExpiresAt: invite.expiresAt,
      acceptedAt: null,
      removedAt: null,
    }
    const member = existing
      ? await prisma.tripMember.update({ where: { id: existing.id }, data: fields })
      : await prisma.tripMember.create({ data: { tripId: params.tripId, email: data.email, ...fields } })

    return apiSuccess(
      {
        members: await getTripRoster(params.tripId),
        invite: { memberId: member.id, path: invite.path, expiresAt: invite.expiresAt.toISOString() },
      },
      201
    )
  }
)
