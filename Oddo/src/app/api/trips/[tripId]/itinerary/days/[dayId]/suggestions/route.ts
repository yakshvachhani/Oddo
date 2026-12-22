// ============================================================
// GET /api/trips/[tripId]/itinerary/days/[dayId]/suggestions
// Feature 6: Smart rule-based activity suggestions
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireTripAccess,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import { suggestionQuerySchema } from '@/lib/validation/suggestions.schema'
import {
  computeActivitySuggestions,
  computeRemainingBudgetNumber,
} from '@/lib/utils/suggestions'
import type { Activity, ActivityCategory } from '@/types'
import type { SuggestionsResponse } from '@/types/suggestions'

export const GET = withErrorHandler(
  async (
    request: NextRequest,
    { params }: { params: { tripId: string; dayId: string } }
  ) => {
    await requireTripAccess(request, params.tripId, 'VIEWER')

    const { searchParams } = new URL(request.url)
    const parsed = suggestionQuerySchema.safeParse({
      category: searchParams.get('category') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      includeOverBudget: searchParams.get('includeOverBudget') ?? undefined,
    })
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.errors[0]?.message ?? 'Invalid query parameters.')
    }

    const { category, limit, includeOverBudget } = parsed.data

    const [trip, day, tripDays, budgetAggregate] = await Promise.all([
      prisma.trip.findUnique({
        where: { id: params.tripId },
        select: { id: true, totalBudget: true, currency: true },
      }),
      prisma.itineraryDay.findFirst({
        where: { id: params.dayId, tripId: params.tripId },
        include: {
          city: { select: { id: true, name: true } },
          items: { select: { id: true, activityId: true, category: true } },
        },
      }),
      prisma.itineraryDay.findMany({
        where: { tripId: params.tripId },
        select: {
          items: { select: { activityId: true, category: true } },
        },
      }),
      prisma.budgetItem.aggregate({
        where: { tripId: params.tripId },
        _sum: { amount: true },
      }),
    ])

    if (!trip) throw new ApiError(404, 'Trip not found.')
    if (!day) throw new ApiError(404, 'Itinerary day not found.')

    const totalSpent = budgetAggregate._sum.amount
      ? parseFloat(budgetAggregate._sum.amount.toString())
      : 0
    const remainingBudgetNum = computeRemainingBudgetNumber(
      trip.totalBudget?.toString() ?? null,
      totalSpent
    )

    // If no city is assigned to the day yet, return gracefully with empty suggestions
    if (!day.cityId || !day.city) {
      const emptyResponse: SuggestionsResponse = {
        tripId: trip.id,
        dayId: day.id,
        cityId: null,
        cityName: null,
        currency: trip.currency,
        totalBudget: trip.totalBudget?.toString() ?? null,
        remainingBudget: remainingBudgetNum !== null ? remainingBudgetNum.toFixed(2) : null,
        isDayEmpty: day.items.length === 0,
        suggestions: [],
        totalCandidates: 0,
      }
      return apiSuccess(emptyResponse)
    }

    const rawActivities = await prisma.activity.findMany({
      where: { cityId: day.cityId },
      orderBy: [{ rating: 'desc' }, { name: 'asc' }],
    })

    const candidates: Activity[] = rawActivities.map((a) => ({
      id: a.id,
      cityId: a.cityId,
      name: a.name,
      description: a.description,
      category: a.category as ActivityCategory,
      durationMinutes: a.durationMinutes,
      estimatedCost: a.estimatedCost?.toString() ?? null,
      currency: a.currency,
      imageUrl: a.imageUrl,
      address: a.address,
      rating: a.rating?.toString() ?? null,
    }))

    const scheduledActivityIds = new Set<string>()
    const tripCategoryCounts: Partial<Record<ActivityCategory, number>> = {}
    for (const d of tripDays) {
      for (const item of d.items) {
        if (item.activityId) scheduledActivityIds.add(item.activityId)
        const cat = item.category as ActivityCategory
        tripCategoryCounts[cat] = (tripCategoryCounts[cat] ?? 0) + 1
      }
    }

    const dayCategoryCounts: Partial<Record<ActivityCategory, number>> = {}
    for (const item of day.items) {
      const cat = item.category as ActivityCategory
      dayCategoryCounts[cat] = (dayCategoryCounts[cat] ?? 0) + 1
    }

    const { suggestions, totalCandidates } = computeActivitySuggestions({
      candidates,
      scheduledActivityIds,
      dayCategoryCounts,
      tripCategoryCounts,
      remainingBudget: remainingBudgetNum,
      categoryFilter: category,
      includeOverBudget,
      limit,
    })

    const response: SuggestionsResponse = {
      tripId: trip.id,
      dayId: day.id,
      cityId: day.city.id,
      cityName: day.city.name,
      currency: trip.currency,
      totalBudget: trip.totalBudget?.toString() ?? null,
      remainingBudget: remainingBudgetNum !== null ? remainingBudgetNum.toFixed(2) : null,
      isDayEmpty: day.items.length === 0,
      suggestions,
      totalCandidates,
    }

    return apiSuccess(response)
  }
)
