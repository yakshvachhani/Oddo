// ============================================================
// GET /api/admin/analytics — Admin-only platform analytics
// Gate: User.isAdmin === true (401 unauthenticated, 403 non-admin)
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { computeTripStatus } from '@/lib/utils/date'
import type { AdminAnalytics, TripStatus } from '@/types'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (request: NextRequest) => {
  await requireAdmin(request)

  const [
    totalUsers,
    totalTrips,
    totalCities,
    totalActivities,
    totalItineraryItems,
    totalBudgetItems,
    totalActiveShares,
    allTripsForStatus,
    popularCityRows,
    popularActivityRows,
    recentTripRows,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.trip.count(),
    prisma.city.count(),
    prisma.activity.count(),
    prisma.itineraryItem.count(),
    prisma.budgetItem.count(),
    prisma.tripShare.count({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    }),
    prisma.trip.findMany({
      select: { startDate: true, endDate: true, status: true },
    }),
    prisma.city.findMany({
      select: {
        id: true,
        name: true,
        country: true,
        countryCode: true,
        _count: {
          select: {
            itineraryDays: true,
            savedDestinations: true,
          },
        },
      },
      orderBy: [
        { itineraryDays: { _count: 'desc' } },
        { savedDestinations: { _count: 'desc' } },
        { name: 'asc' },
      ],
      take: 10,
    }),
    prisma.activity.findMany({
      select: {
        id: true,
        name: true,
        category: true,
        rating: true,
        city: { select: { name: true, country: true } },
        _count: {
          select: {
            itineraryItems: true,
          },
        },
      },
      orderBy: [
        { itineraryItems: { _count: 'desc' } },
        { rating: 'desc' },
        { name: 'asc' },
      ],
      take: 10,
    }),
    prisma.trip.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        status: true,
        startDate: true,
        endDate: true,
        createdAt: true,
        user: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
    }),
  ])

  const tripsByStatus: Record<TripStatus, number> = {
    DRAFT: 0,
    PLANNED: 0,
    ONGOING: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  }

  for (const trip of allTripsForStatus) {
    const derived = computeTripStatus(
      trip.startDate.toISOString().split('T')[0],
      trip.endDate.toISOString().split('T')[0],
      trip.status
    )
    tripsByStatus[derived] += 1
  }

  const payload: AdminAnalytics = {
    totals: {
      users: totalUsers,
      trips: totalTrips,
      cities: totalCities,
      activities: totalActivities,
      itineraryItems: totalItineraryItems,
      budgetItems: totalBudgetItems,
      activeShares: totalActiveShares,
    },
    tripsByStatus,
    popularCities: popularCityRows.map((c) => ({
      id: c.id,
      name: c.name,
      country: c.country,
      countryCode: c.countryCode,
      tripDayCount: c._count.itineraryDays,
      savedCount: c._count.savedDestinations,
    })),
    popularActivities: popularActivityRows.map((a) => ({
      id: a.id,
      name: a.name,
      cityName: a.city.name,
      country: a.city.country,
      category: a.category as AdminAnalytics['popularActivities'][number]['category'],
      rating: a.rating ? a.rating.toString() : null,
      usageCount: a._count.itineraryItems,
    })),
    recentTrips: recentTripRows.map((t) => {
      const startDate = t.startDate.toISOString().split('T')[0]
      const endDate = t.endDate.toISOString().split('T')[0]
      return {
        id: t.id,
        title: t.title,
        status: computeTripStatus(startDate, endDate, t.status),
        ownerName: t.user.fullName,
        ownerEmail: t.user.email,
        startDate,
        endDate,
        createdAt: t.createdAt.toISOString(),
      }
    }),
    generatedAt: new Date().toISOString(),
  }

  return apiSuccess(payload)
})
