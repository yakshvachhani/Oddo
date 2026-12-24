// ============================================================
// PATCH  /api/trips/[tripId]/packing/[itemId] — Toggle packed / edit item
// DELETE /api/trips/[tripId]/packing/[itemId] — Remove item
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { updatePackingItemSchema } from '@/lib/validation/tripModules.schema'

type Params = { params: { tripId: string; itemId: string } }

export const PATCH = withErrorHandler(async (request: NextRequest, { params }: Params) => {
  await requireTripAccess(request, params.tripId, 'edit')
  const data = await parseBody(request, updatePackingItemSchema)

  const existing = await prisma.packingItem.findFirst({
    where: { id: params.itemId, tripId: params.tripId },
  })
  if (!existing) throw new ApiError(404, 'Packing item not found.')

  const item = await prisma.packingItem.update({ where: { id: params.itemId }, data })

  return apiSuccess({ item })
})

export const DELETE = withErrorHandler(async (request: NextRequest, { params }: Params) => {
  await requireTripAccess(request, params.tripId, 'edit')

  const { count } = await prisma.packingItem.deleteMany({
    where: { id: params.itemId, tripId: params.tripId },
  })
  if (count === 0) throw new ApiError(404, 'Packing item not found.')

  return apiSuccess({ id: params.itemId })
})
