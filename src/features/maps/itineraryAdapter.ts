// ============================================================
// Adapts persisted itinerary days (API shape) into TripActivity
// pins for InteractiveTripMap.
// ============================================================

import type { ActivityCategory, ItineraryDay, ItineraryItem } from '@/types'
import type { Coordinates, PlaceCategory, TimeSlot, TripActivity } from '@/types/trip'

const CATEGORY_TO_PLACE: Record<ActivityCategory, PlaceCategory> = {
  SIGHTSEEING: 'ATTRACTION',
  CULTURE: 'ATTRACTION',
  FOOD: 'RESTAURANT',
  ADVENTURE: 'NATURE',
  SHOPPING: 'SHOPPING',
  WELLNESS: 'OTHER',
  TRANSPORT: 'TRANSIT',
  OTHER: 'OTHER',
}

function parseCoordinates(lat: string | null, lng: string | null): Coordinates | undefined {
  if (lat == null || lng == null) return undefined
  const parsed = { lat: Number(lat), lng: Number(lng) }
  return Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng) ? parsed : undefined
}

function slotFor(startTime: string | null): TimeSlot {
  const hour = startTime ? Number(startTime.slice(0, 2)) : 9
  if (hour < 12) return 'MORNING'
  if (hour < 17) return 'AFTERNOON'
  return 'EVENING'
}

function toTripActivity(day: ItineraryDay, item: ItineraryItem): TripActivity {
  return {
    id: item.id,
    dayId: day.id,
    dayNumber: day.dayNumber,
    title: item.title,
    description: item.description ?? undefined,
    category: CATEGORY_TO_PLACE[item.category] ?? 'OTHER',
    slot: slotFor(item.startTime),
    startTime: item.startTime ?? '',
    endTime: item.endTime ?? '',
    durationMinutes: item.durationMinutes ?? 0,
    estimatedCostUsd: item.estimatedCost ? Number(item.estimatedCost) : 0,
    coordinates: parseCoordinates(item.latitude, item.longitude),
    rating: item.activity?.rating ? Number(item.activity.rating) : undefined,
    notes: item.notes ?? undefined,
    // sortOrder restarts each day; the map draws one route in sortOrder,
    // so make it trip-global (day-major) to keep the route chronological.
    sortOrder: day.dayNumber * 10_000 + item.sortOrder,
    source: 'MANUAL',
  }
}

/** Flattens days into map activities, optionally limited to one day. */
export function itineraryToMapActivities(days: ItineraryDay[], dayId?: string | null): TripActivity[] {
  return days
    .filter((day) => !dayId || day.id === dayId)
    .flatMap((day) => day.items.map((item) => toTripActivity(day, item)))
}

/** First city with coordinates (the given day's city wins) — where to start when placing a pin. */
export function itineraryFallbackCenter(days: ItineraryDay[], dayId?: string | null): Coordinates | undefined {
  const ordered = dayId ? [...days].sort((a, b) => Number(b.id === dayId) - Number(a.id === dayId)) : days
  for (const day of ordered) {
    const coords = day.city && parseCoordinates(day.city.latitude, day.city.longitude)
    if (coords) return coords
  }
  return undefined
}
