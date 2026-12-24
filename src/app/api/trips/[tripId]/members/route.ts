// ============================================================
// GET  /api/trips/[tripId]/members — Trip roster (owner + members)
// POST /api/trips/[tripId]/members — Add a member by email
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripOwnership, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { memberSchema } from '@/lib/validation/tripModules.schema'
import { getTripRoster } from '@/lib/trips/roster'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripOwnership(request, params.tripId)
    return apiSuccess({ members: await getTripRoster(params.tripId) })
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripOwnership(request, params.tripId)
    const data = await parseBody(request, memberSchema)

    const roster = await getTripRoster(params.tripId)
    if (roster.some((m) => m.email === data.email)) {
      throw new ApiError(409, 'That person is already on this trip.')
    }

    await prisma.tripMember.create({
      data: {
        tripId: params.tripId,
        email: data.email,
        name: data.name?.trim() || null,
        role: data.role,
      },
    })

    return apiSuccess({ members: await getTripRoster(params.tripId) }, 201)
  }
)
