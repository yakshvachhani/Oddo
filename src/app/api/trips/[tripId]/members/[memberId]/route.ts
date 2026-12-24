// ============================================================
// PATCH  /api/trips/[tripId]/members/[memberId] — Change role / name (owner)
// DELETE /api/trips/[tripId]/members/[memberId] — Remove a member (owner),
//        or pass memberId "me" to leave the trip yourself.
// ------------------------------------------------------------
// Removing/leaving ends access immediately. The row is kept (status REMOVED)
// so expense splits, journal entries and photos stay, and past expenses keep
// the person's name.
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { updateMemberSchema } from '@/lib/validation/tripModules.schema'
import { getTripRoster } from '@/lib/trips/roster'

type Params = { params: { tripId: string; memberId: string } }

const ENDED = {
  status: 'REMOVED',
  removedAt: new Date(),
  inviteTokenHash: null,
  inviteExpiresAt: null,
}

async function findActiveMember({ params }: Params) {
  const member = await prisma.tripMember.findFirst({
    where: { id: params.memberId, tripId: params.tripId, status: { not: 'REMOVED' } },
  })
  if (!member) throw new ApiError(404, 'Member not found.')
  return member
}

export const PATCH = withErrorHandler(async (request: NextRequest, ctx: Params) => {
  await requireTripAccess(request, ctx.params.tripId, 'owner')
  await findActiveMember(ctx)
  const data = await parseBody(request, updateMemberSchema)

  await prisma.tripMember.update({ where: { id: ctx.params.memberId }, data })

  return apiSuccess({ members: await getTripRoster(ctx.params.tripId) })
})

export const DELETE = withErrorHandler(async (request: NextRequest, ctx: Params) => {
  if (ctx.params.memberId === 'me') {
    const { userId, role } = await requireTripAccess(request, ctx.params.tripId, 'view')
    if (role === 'OWNER') {
      throw new ApiError(400, 'The owner cannot leave the trip. Delete the trip instead.')
    }
    await prisma.tripMember.updateMany({
      where: { tripId: ctx.params.tripId, userId, status: 'ACCEPTED' },
      data: { ...ENDED, removedAt: new Date() },
    })
    return apiSuccess({ left: true })
  }

  await requireTripAccess(request, ctx.params.tripId, 'owner')
  await findActiveMember(ctx)
  await prisma.tripMember.update({
    where: { id: ctx.params.memberId },
    data: { ...ENDED, removedAt: new Date() },
  })

  return apiSuccess({ members: await getTripRoster(ctx.params.tripId) })
})
