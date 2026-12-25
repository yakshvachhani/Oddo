// ============================================================
// GET /api/trips/[tripId]/print — everything the printable itinerary shows.
// One explicit allow-list of fields, so nothing private can slip in:
//   - never travel notes or documents (private to their author)
//   - never itinerary/day/booking free-text notes
//   - never who paid or who owes what (only category totals)
//   - booking confirmation codes only for owners and editors
// Any accepted member may read it (view level); everyone else gets 404.
// ?offline=1 (used for the saved-offline copy) drops confirmation codes for every role.
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { ALL_BUDGET_CATEGORIES } from '@/lib/utils/budget'

export interface PrintableTrip {
  trip: {
    title: string
    description: string | null
    startDate: string
    endDate: string
    currency: string
    totalBudget: string | null
    myRole: 'OWNER' | 'EDITOR' | 'VIEWER'
  }
  days: Array<{
    dayNumber: number
    date: string
    city: string | null
    items: Array<{
      title: string
      description: string | null
      category: string
      startTime: string | null
      endTime: string | null
      estimatedCost: string | null
      currency: string
    }>
  }>
  bookings: Array<{
    type: string
    title: string
    provider: string | null
    /** null for viewers */
    confirmationNumber: string | null
    startDateTime: string
    endDateTime: string | null
    location: string | null
  }>
  budget: {
    currency: string
    totalBudget: string | null
    totalEstimated: string
    totalPaid: string
    remaining: string | null
    byCategory: Record<string, string>
  }
}

const day = (d: Date) => d.toISOString().split('T')[0]

export const GET = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { role } = await requireTripAccess(request, params.tripId, 'view')
    const hideCodes = role === 'VIEWER' || request.nextUrl.searchParams.get('offline') === '1'

    const [trip, days, bookings, budgetItems] = await Promise.all([
      prisma.trip.findUnique({ where: { id: params.tripId } }),
      prisma.itineraryDay.findMany({
        where: { tripId: params.tripId },
        orderBy: { dayNumber: 'asc' },
        include: {
          city: { select: { name: true, country: true } },
          items: { orderBy: [{ startTime: 'asc' }, { sortOrder: 'asc' }] },
        },
      }),
      prisma.booking.findMany({ where: { tripId: params.tripId }, orderBy: { startDateTime: 'asc' } }),
      prisma.budgetItem.findMany({
        where: { tripId: params.tripId },
        select: { category: true, amount: true, isPaid: true },
      }),
    ])
    if (!trip) throw new ApiError(404, 'Trip not found.')

    const total = (rows: typeof budgetItems) => rows.reduce((sum, r) => sum + Number(r.amount), 0)
    const totalEstimated = total(budgetItems)
    const byCategory: Record<string, string> = {}
    for (const cat of ALL_BUDGET_CATEGORIES) {
      byCategory[cat] = total(budgetItems.filter((b) => b.category === cat)).toFixed(2)
    }

    const payload: PrintableTrip = {
      trip: {
        title: trip.title,
        description: trip.description,
        startDate: day(trip.startDate),
        endDate: day(trip.endDate),
        currency: trip.currency,
        totalBudget: trip.totalBudget?.toString() ?? null,
        myRole: role,
      },
      days: days.map((d) => ({
        dayNumber: d.dayNumber,
        date: day(d.date),
        city: d.city ? `${d.city.name}, ${d.city.country}` : null,
        items: d.items.map((i) => ({
          title: i.title,
          description: i.description,
          category: i.category,
          startTime: i.startTime,
          endTime: i.endTime,
          estimatedCost: i.estimatedCost?.toString() ?? null,
          currency: i.currency,
        })),
      })),
      bookings: bookings.map((b) => ({
        type: b.type,
        title: b.title,
        provider: b.provider,
        confirmationNumber: hideCodes ? null : b.confirmationNumber,
        startDateTime: b.startDateTime,
        endDateTime: b.endDateTime,
        location: b.location,
      })),
      budget: {
        currency: trip.currency,
        totalBudget: trip.totalBudget?.toString() ?? null,
        totalEstimated: totalEstimated.toFixed(2),
        totalPaid: total(budgetItems.filter((b) => b.isPaid)).toFixed(2),
        remaining: trip.totalBudget ? (Number(trip.totalBudget) - totalEstimated).toFixed(2) : null,
        byCategory,
      },
    }
    return apiSuccess(payload)
  }
)
