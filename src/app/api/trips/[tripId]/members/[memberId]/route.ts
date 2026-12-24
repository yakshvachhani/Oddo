// ============================================================
// PATCH  /api/trips/[tripId]/members/[memberId] — Change role / name
// DELETE /api/trips/[tripId]/members/[memberId] — Remove a member
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripOwnership, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { updateMemberSchema } from '@/lib/validation/tripModules.schema'
import { getTripRoster } from '@/lib/trips/roster'

type Params = { params: { tripId: string; memberId: string } }

async function findMember({ params }: Params) {
  const member = await prisma.tripMember.findFirst({
    where: { id: params.memberId, tripId: params.tripId },
  })
  if (!member) throw new ApiError(404, 'Member not found.')
  return member
}

export const PATCH = withErrorHandler(async (request: NextRequest, ctx: Params) => {
  await requireTripOwnership(request, ctx.params.tripId)
  await findMember(ctx)
  const data = await parseBody(request, updateMemberSchema)

  await prisma.tripMember.update({ where: { id: ctx.params.memberId }, data })

  return apiSuccess({ members: await getTripRoster(ctx.params.tripId) })
})

export const DELETE = withErrorHandler(async (request: NextRequest, ctx: Params) => {
  await requireTripOwnership(request, ctx.params.tripId)
  const member = await findMember(ctx)

  // Keep the ledger consistent: don't orphan splits or payments
  const involved = await prisma.budgetItem.count({
    where: {
      tripId: ctx.params.tripId,
      OR: [
        { paidByEmail: member.email },
        { splits: { some: { memberEmail: member.email } } },
      ],
    },
  })
  if (involved > 0) {
    throw new ApiError(409, 'This member is part of shared expenses. Remove those expenses first.')
  }

  await prisma.tripMember.delete({ where: { id: ctx.params.memberId } })

  return apiSuccess({ members: await getTripRoster(ctx.params.tripId) })
})
