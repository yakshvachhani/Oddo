// ============================================================
// Maps AI planner suggestions onto persisted itinerary items.
// ============================================================

import type { ActivityCategory, CreateItineraryItemRequest } from '@/types'
import type { AISuggestedActivity, PlaceCategory } from '@/types/trip'
import { convertCurrency } from '@/services/currencyService'

const PLACE_TO_ACTIVITY: Record<PlaceCategory, ActivityCategory> = {
  ATTRACTION: 'SIGHTSEEING',
  RESTAURANT: 'FOOD',
  NATURE: 'ADVENTURE',
  SHOPPING: 'SHOPPING',
  TRANSIT: 'TRANSPORT',
  HOTEL: 'OTHER',
  OTHER: 'OTHER',
}

export function aiActivityToItemRequest(
  act: AISuggestedActivity,
  tripCurrency: string,
  sortOrder: number
): CreateItineraryItemRequest {
  const cost = act.estimatedCostUsd > 0 ? convertCurrency(act.estimatedCostUsd, 'USD', tripCurrency) : 0
  // The items API rejects end <= start; drop a bad end time rather than fail the add
  const endTime = act.endTime && act.startTime && act.endTime > act.startTime ? act.endTime : undefined

  return {
    title: act.title.slice(0, 200),
    description: act.description ? act.description.slice(0, 500) : undefined,
    category: PLACE_TO_ACTIVITY[act.category] ?? 'OTHER',
    startTime: act.startTime || undefined,
    endTime,
    durationMinutes: act.durationMinutes > 0 ? Math.min(act.durationMinutes, 1440) : undefined,
    estimatedCost: cost > 0 ? cost : undefined,
    currency: tripCurrency,
    sortOrder,
    notes: act.address ? act.address.slice(0, 500) : undefined,
    latitude: act.coordinates?.lat,
    longitude: act.coordinates?.lng,
  }
}
