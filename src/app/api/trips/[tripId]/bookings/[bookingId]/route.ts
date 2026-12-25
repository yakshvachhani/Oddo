// ============================================================
// PATCH  /api/trips/[tripId]/bookings/[bookingId] — Update a booking
// DELETE /api/trips/[tripId]/bookings/[bookingId] — Delete a booking
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { updateBookingSchema } from '@/lib/validation/tripModules.schema'
import { editConflict, versionGuard } from '@/lib/trips/concurrency'

type Params = { params: { tripId: string; bookingId: string } }

async function findBooking({ params }: Params) {
  const booking = await prisma.booking.findFirst({
    where: { id: params.bookingId, tripId: params.tripId },
  })
  if (!booking) throw new ApiError(404, 'Booking not found.')
  return booking
}

export const PATCH = withErrorHandler(async (request: NextRequest, ctx: Params) => {
  await requireTripAccess(request, ctx.params.tripId, 'edit')
  await findBooking(ctx)
  const { ifUpdatedAt, ...data } = await parseBody(request, updateBookingSchema)

  const { count } = await prisma.booking.updateMany({
    where: { id: ctx.params.bookingId, ...versionGuard(ifUpdatedAt) },
    data,
  })
  if (count === 0) throw editConflict()
  const booking = await prisma.booking.findUniqueOrThrow({ where: { id: ctx.params.bookingId } })

  return apiSuccess({ booking })
})

export const DELETE = withErrorHandler(async (request: NextRequest, ctx: Params) => {
  await requireTripAccess(request, ctx.params.tripId, 'edit')
  await findBooking(ctx)

  await prisma.booking.delete({ where: { id: ctx.params.bookingId } })

  return apiSuccess({ id: ctx.params.bookingId })
})
