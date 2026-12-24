// ============================================================
// GET  /api/trips/[tripId]/journal — List journal entries for a trip
// POST /api/trips/[tripId]/journal — Post a journal entry
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripOwnership, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { journalEntrySchema } from '@/lib/validation/tripModules.schema'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripOwnership(request, params.tripId)

    const entries = await prisma.journalEntry.findMany({
      where: { tripId: params.tripId },
      orderBy: [{ dayNumber: 'asc' }, { createdAt: 'desc' }],
    })

    return apiSuccess({ entries })
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { userId } = await requireTripOwnership(request, params.tripId)
    const data = await parseBody(request, journalEntrySchema)

    const entry = await prisma.journalEntry.create({
      data: { tripId: params.tripId, userId, ...data },
    })

    return apiSuccess({ entry }, 201)
  }
)
