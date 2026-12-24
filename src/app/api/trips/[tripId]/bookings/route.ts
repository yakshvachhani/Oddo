// ============================================================
// GET  /api/trips/[tripId]/bookings — List bookings for a trip
// POST /api/trips/[tripId]/bookings — Create a booking
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { bookingSchema } from '@/lib/validation/tripModules.schema'

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { role } = await requireTripAccess(request, params.tripId, 'view')

    const bookings = await prisma.booking.findMany({
      where: { tripId: params.tripId },
      orderBy: { startDateTime: 'asc' },
    })

    // Confirmation codes can be used to change or cancel a booking: viewers don't get them
    return apiSuccess({
      bookings: role === 'VIEWER' ? bookings.map((b) => ({ ...b, confirmationNumber: null })) : bookings,
    })
  }
)

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'edit')
    const data = await parseBody(request, bookingSchema)

    const booking = await prisma.booking.create({
      data: { tripId: params.tripId, ...data },
    })

    return apiSuccess({ booking }, 201)
  }
)
