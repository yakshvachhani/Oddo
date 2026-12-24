// ============================================================
// GET  /api/trips/[tripId]/bookings — List bookings for a trip
// POST /api/trips/[tripId]/bookings — Create a booking
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripOwnership, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { bookingSchema } from '@/lib/validation/tripModules.schema'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripOwnership(request, params.tripId)

    const bookings = await prisma.booking.findMany({
      where: { tripId: params.tripId },
      orderBy: { startDateTime: 'asc' },
    })

    return apiSuccess({ bookings })
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripOwnership(request, params.tripId)
    const data = await parseBody(request, bookingSchema)

    const booking = await prisma.booking.create({
      data: { tripId: params.tripId, ...data },
    })

    return apiSuccess({ booking }, 201)
  }
)
