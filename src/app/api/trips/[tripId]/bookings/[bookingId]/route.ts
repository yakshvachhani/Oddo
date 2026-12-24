// ============================================================
// PATCH  /api/trips/[tripId]/bookings/[bookingId] — Update a booking
// DELETE /api/trips/[tripId]/bookings/[bookingId] — Delete a booking
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripOwnership, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { updateBookingSchema } from '@/lib/validation/tripModules.schema'

type Params = { params: { tripId: string; bookingId: string } }

async function findBooking({ params }: Params) {
  const booking = await prisma.booking.findFirst({
    where: { id: params.bookingId, tripId: params.tripId },
  })
  if (!booking) throw new ApiError(404, 'Booking not found.')
  return booking
}

export const PATCH = withErrorHandler(async (request: NextRequest, ctx: Params) => {
  await requireTripOwnership(request, ctx.params.tripId)
  await findBooking(ctx)
  const data = await parseBody(request, updateBookingSchema)

  const booking = await prisma.booking.update({
    where: { id: ctx.params.bookingId },
    data,
  })

  return apiSuccess({ booking })
})

export const DELETE = withErrorHandler(async (request: NextRequest, ctx: Params) => {
  await requireTripOwnership(request, ctx.params.tripId)
  await findBooking(ctx)

  await prisma.booking.delete({ where: { id: ctx.params.bookingId } })

  return apiSuccess({ id: ctx.params.bookingId })
})
