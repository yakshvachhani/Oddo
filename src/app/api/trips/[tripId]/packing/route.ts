// ============================================================
// GET  /api/trips/[tripId]/packing — List packing items for a trip
// POST /api/trips/[tripId]/packing — Add one item, or { items: [...] } in bulk
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { createPackingSchema } from '@/lib/validation/tripModules.schema'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'view')

    const items = await prisma.packingItem.findMany({
      where: { tripId: params.tripId },
      orderBy: { name: 'asc' },
    })

    return apiSuccess({ items })
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'edit')
    const data = await parseBody(request, createPackingSchema)
    const rows = 'items' in data ? data.items : [data]

    const items = await prisma.$transaction(
      rows.map((row) => prisma.packingItem.create({ data: { tripId: params.tripId, ...row } }))
    )

    return apiSuccess({ items }, 201)
  }
)
