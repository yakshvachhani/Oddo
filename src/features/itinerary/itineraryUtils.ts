// ============================================================
// Itinerary Pure State Utilities — Developer 1
// ============================================================
// All date generation, slot timestamp recalculation, drag-and-drop
// reordering (same-day & cross-day), and packing progress logic.
// Kept pure for straightforward unit testing.
// ============================================================

import type {
  Destination,
  PackingCategory,
  PackingItem,
  PackingList,
  PackingListTemplate,
  TimeSlot,
  TripActivity,
  TripDay,
  TripPlan,
} from '@/types/trip'
import { getFeaturedDestinations, getPlacesForDestination } from '@/services/placesService'

export const TIME_SLOTS: TimeSlot[] = ['MORNING', 'AFTERNOON', 'EVENING']

export const SLOT_META: Record<
  TimeSlot,
  { label: string; rangeLabel: string; startHourMinutes: number; defaultGapMinutes: number }
> = {
  MORNING: { label: 'Morning', rangeLabel: '08:00 – 12:00', startHourMinutes: 9 * 60, defaultGapMinutes: 15 },
  AFTERNOON: { label: 'Afternoon', rangeLabel: '12:00 – 17:30', startHourMinutes: 13 * 60, defaultGapMinutes: 15 },
  EVENING: { label: 'Evening', rangeLabel: '17:30 – 22:00', startHourMinutes: 18 * 60, defaultGapMinutes: 15 },
}

export const PACKING_CATEGORIES: PackingCategory[] = [
  'CLOTHING',
  'ELECTRONICS',
  'DOCUMENTS',
  'TOILETRIES',
  'OTHER',
]

export const PACKING_CATEGORY_LABELS: Record<PackingCategory, string> = {
  CLOTHING: 'Clothing',
  ELECTRONICS: 'Electronics',
  DOCUMENTS: 'Documents',
  TOILETRIES: 'Toiletries',
  OTHER: 'Other',
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function minutesToTimeString(totalMinutes: number): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0')
  const mm = String(clamped % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function timeStringToMinutes(time: string): number {
  const [h, m] = time.split(':').map((n) => parseInt(n, 10))
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 9 * 60
  return h * 60 + m
}

/**
 * Generates inclusive YYYY-MM-DD date strings between startDate and endDate.
 */
export function buildDateRange(startDate: string, endDate: string): string[] {
  const start = new Date(`${startDate}T00:00:00Z`)
  const end = new Date(`${endDate}T00:00:00Z`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return [startDate]
  }
  const dates: string[] = []
  const cursor = new Date(start)
  let guard = 0
  while (cursor <= end && guard < 60) {
    dates.push(cursor.toISOString().split('T')[0])
    cursor.setUTCDate(cursor.getUTCDate() + 1)
    guard++
  }
  return dates
}

/**
 * Auto-generates Day 1..N tabs/sections from start/end dates, preserving any
 * existing day activities when editing trip dates.
 */
export function generateDaysForTrip(
  startDate: string,
  endDate: string,
  destinations: Destination[],
  existingDays: TripDay[] = []
): TripDay[] {
  const dates = buildDateRange(startDate, endDate)
  return dates.map((date, idx) => {
    const dayNumber = idx + 1
    const existing = existingDays[idx]
    const dest =
      destinations.length > 0
        ? destinations[Math.min(destinations.length - 1, Math.floor((idx / dates.length) * destinations.length))]
        : undefined
    return {
      id: existing?.id ?? createId(`day-${dayNumber}`),
      dayNumber,
      date,
      destinationId: existing?.destinationId ?? dest?.id,
      cityLabel: existing?.cityLabel ?? dest?.city,
      notes: existing?.notes,
      activities: existing?.activities ?? [],
    }
  })
}

/**
 * Re-normalizes sortOrder and sequentially recalculates start/end timestamps
 * inside each Morning / Afternoon / Evening slot for a day.
 */
export function recalculateSlotTimestamps(activities: TripActivity[], dayId: string): TripActivity[] {
  const updated: TripActivity[] = []
  let globalOrder = 0

  for (const slot of TIME_SLOTS) {
    const meta = SLOT_META[slot]
    const slotItems = activities
      .filter((a) => a.slot === slot)
      .sort((a, b) => a.sortOrder - b.sortOrder)

    let cursor = meta.startHourMinutes
    for (const item of slotItems) {
      const duration = Math.max(15, item.durationMinutes || 60)
      const startTime = minutesToTimeString(cursor)
      const endTime = minutesToTimeString(cursor + duration)
      updated.push({
        ...item,
        dayId,
        slot,
        startTime,
        endTime,
        durationMinutes: duration,
        sortOrder: globalOrder++,
      })
      cursor += duration + meta.defaultGapMinutes
    }
  }

  return updated
}

/**
 * Moves an activity within the same day or across different days/slots,
 * updating ordering and slot timestamps automatically.
 */
export function moveActivityBetweenDays(
  days: TripDay[],
  params: {
    activityId: string
    sourceDayId: string
    targetDayId: string
    targetSlot: TimeSlot
    targetIndex?: number
  }
): TripDay[] {
  const { activityId, sourceDayId, targetDayId, targetSlot, targetIndex } = params
  const sourceDay = days.find((d) => d.id === sourceDayId)
  if (!sourceDay) return days

  const dragged = sourceDay.activities.find((a) => a.id === activityId)
  if (!dragged) return days

  const updatedDragged: TripActivity = {
    ...dragged,
    dayId: targetDayId,
    slot: targetSlot,
  }

  return days.map((day) => {
    // Same-day reorder/slot move
    if (day.id === sourceDayId && day.id === targetDayId) {
      const without = day.activities.filter((a) => a.id !== activityId)
      const targetSlotItems = without
        .filter((a) => a.slot === targetSlot)
        .sort((a, b) => a.sortOrder - b.sortOrder)
      const insertAt =
        targetIndex === undefined
          ? targetSlotItems.length
          : Math.max(0, Math.min(targetIndex, targetSlotItems.length))

      targetSlotItems.splice(insertAt, 0, updatedDragged)
      const reindexedSlot = targetSlotItems.map((it, idx) => ({ ...it, sortOrder: idx }))
      const others = without.filter((a) => a.slot !== targetSlot)
      return {
        ...day,
        activities: recalculateSlotTimestamps([...others, ...reindexedSlot], day.id),
      }
    }

    // Source day removal (cross-day move)
    if (day.id === sourceDayId) {
      const remaining = day.activities.filter((a) => a.id !== activityId)
      return {
        ...day,
        activities: recalculateSlotTimestamps(remaining, day.id),
      }
    }

    // Target day insertion (cross-day move)
    if (day.id === targetDayId) {
      const targetSlotItems = day.activities
        .filter((a) => a.slot === targetSlot)
        .sort((a, b) => a.sortOrder - b.sortOrder)
      const insertAt =
        targetIndex === undefined
          ? targetSlotItems.length
          : Math.max(0, Math.min(targetIndex, targetSlotItems.length))

      targetSlotItems.splice(insertAt, 0, updatedDragged)
      const reindexedSlot = targetSlotItems.map((it, idx) => ({ ...it, sortOrder: idx }))
      const others = day.activities.filter((a) => a.slot !== targetSlot)
      return {
        ...day,
        activities: recalculateSlotTimestamps([...others, ...reindexedSlot], day.id),
      }
    }

    return day
  })
}

/**
 * Replaces a day's activities in a given optimized order while keeping
 * each item's time slot assigned sequentially for a realistic timeline.
 */
export function applyOptimizedOrderToDay(
  day: TripDay,
  orderedActivities: TripActivity[]
): TripDay {
  const total = orderedActivities.length
  const reassigned = orderedActivities.map((act, idx) => {
    let slot: TimeSlot = 'MORNING'
    if (total <= 2) {
      slot = idx === 0 ? 'MORNING' : 'AFTERNOON'
    } else {
      const ratio = idx / total
      slot = ratio < 0.34 ? 'MORNING' : ratio < 0.68 ? 'AFTERNOON' : 'EVENING'
    }
    return {
      ...act,
      slot,
      sortOrder: idx,
    }
  })

  return {
    ...day,
    activities: recalculateSlotTimestamps(reassigned, day.id),
  }
}

/**
 * Computes overall and per-category packing progress metrics (0–100%).
 */
export function computePackingProgress(items: PackingItem[]): {
  total: number
  packed: number
  percent: number
  byCategory: Record<PackingCategory, { total: number; packed: number; percent: number }>
} {
  const byCategory = PACKING_CATEGORIES.reduce(
    (acc, cat) => {
      const catItems = items.filter((i) => i.category === cat)
      const packed = catItems.filter((i) => i.packed).length
      acc[cat] = {
        total: catItems.length,
        packed,
        percent: catItems.length === 0 ? 0 : Math.round((packed / catItems.length) * 100),
      }
      return acc
    },
    {} as Record<PackingCategory, { total: number; packed: number; percent: number }>
  )

  const total = items.length
  const packed = items.filter((i) => i.packed).length
  const percent = total === 0 ? 0 : Math.round((packed / total) * 100)

  return { total, packed, percent, byCategory }
}

/**
 * Applies a saved packing template to produce fresh unchecked PackingItems.
 */
export function instantiatePackingTemplate(template: PackingListTemplate): PackingList {
  return {
    templateId: template.id,
    updatedAt: new Date().toISOString(),
    items: template.items.map((item) => ({
      ...item,
      id: createId('pack'),
      packed: false,
    })),
  }
}

export const DEFAULT_PACKING_TEMPLATES: PackingListTemplate[] = [
  {
    id: 'tpl-essentials',
    name: 'International City Essentials',
    description: 'Balanced checklist for 3–7 day multi-city adventures.',
    createdAt: '2026-12-01T00:00:00.000Z',
    items: [
      { label: 'Passport & printed visa copies', category: 'DOCUMENTS', quantity: 1 },
      { label: 'Travel insurance confirmation', category: 'DOCUMENTS', quantity: 1 },
      { label: 'Universal power adapter', category: 'ELECTRONICS', quantity: 1 },
      { label: 'Portable power bank & cable', category: 'ELECTRONICS', quantity: 1 },
      { label: 'Comfortable walking shoes', category: 'CLOTHING', quantity: 1 },
      { label: 'Weather-layer jacket', category: 'CLOTHING', quantity: 1 },
      { label: 'Daily outfits', category: 'CLOTHING', quantity: 4 },
      { label: 'Toothbrush & travel toothpaste', category: 'TOILETRIES', quantity: 1 },
      { label: 'Sunscreen & lip balm', category: 'TOILETRIES', quantity: 1 },
    ],
  },
  {
    id: 'tpl-weekend',
    name: 'Light Weekend Carry-On',
    description: 'Minimal packing template for short getaways.',
    createdAt: '2026-12-01T00:00:00.000Z',
    items: [
      { label: 'Government ID / Driver license', category: 'DOCUMENTS', quantity: 1 },
      { label: 'Phone charger', category: 'ELECTRONICS', quantity: 1 },
      { label: 'T-shirts / tops', category: 'CLOTHING', quantity: 3 },
      { label: 'Compact toiletry pouch', category: 'TOILETRIES', quantity: 1 },
    ],
  },
]

/**
 * Creates a rich initial sample trip so the planner opens with live
 * pins, routes, slots, and a starter packing list out of the box.
 */
export function createSampleTrip(): TripPlan {
  const destinations = getFeaturedDestinations().filter((d) =>
    ['Tokyo', 'Kyoto'].includes(d.city)
  )
  const tokyoPlaces = getPlacesForDestination('Tokyo')
  const kyotoPlaces = getPlacesForDestination('Kyoto')

  const day1Id = 'day-sample-1'
  const day2Id = 'day-sample-2'
  const day3Id = 'day-sample-3'

  const day1Activities = recalculateSlotTimestamps(
    [
      {
        id: 'act-sample-1',
        dayId: day1Id,
        title: tokyoPlaces[1]?.name ?? 'Asakusa Boutique Inn',
        description: tokyoPlaces[1]?.description,
        category: 'HOTEL',
        slot: 'MORNING',
        startTime: '09:00',
        endTime: '10:00',
        durationMinutes: 60,
        estimatedCostUsd: tokyoPlaces[1]?.estimatedCostUsd ?? 110,
        address: tokyoPlaces[1]?.address,
        coordinates: tokyoPlaces[1]?.coordinates,
        rating: tokyoPlaces[1]?.rating,
        sortOrder: 0,
        source: 'MANUAL',
      },
      {
        id: 'act-sample-2',
        dayId: day1Id,
        title: tokyoPlaces[3]?.name ?? 'Shibuya Crossing',
        description: tokyoPlaces[3]?.description,
        category: 'ATTRACTION',
        slot: 'AFTERNOON',
        startTime: '13:00',
        endTime: '14:00',
        durationMinutes: 60,
        estimatedCostUsd: 0,
        address: tokyoPlaces[3]?.address,
        coordinates: tokyoPlaces[3]?.coordinates,
        rating: tokyoPlaces[3]?.rating,
        sortOrder: 1,
        source: 'MANUAL',
      },
      {
        id: 'act-sample-3',
        dayId: day1Id,
        title: tokyoPlaces[2]?.name ?? 'Senso-ji Temple',
        description: tokyoPlaces[2]?.description,
        category: 'ATTRACTION',
        slot: 'AFTERNOON',
        startTime: '14:15',
        endTime: '15:45',
        durationMinutes: 90,
        estimatedCostUsd: 0,
        address: tokyoPlaces[2]?.address,
        coordinates: tokyoPlaces[2]?.coordinates,
        rating: tokyoPlaces[2]?.rating,
        sortOrder: 2,
        source: 'MANUAL',
      },
      {
        id: 'act-sample-4',
        dayId: day1Id,
        title: tokyoPlaces[6]?.name ?? 'Tsukiji Outer Market',
        description: tokyoPlaces[6]?.description,
        category: 'RESTAURANT',
        slot: 'EVENING',
        startTime: '18:00',
        endTime: '19:30',
        durationMinutes: 90,
        estimatedCostUsd: 28,
        address: tokyoPlaces[6]?.address,
        coordinates: tokyoPlaces[6]?.coordinates,
        rating: tokyoPlaces[6]?.rating,
        sortOrder: 3,
        source: 'MANUAL',
      },
    ],
    day1Id
  )

  const day2Activities = recalculateSlotTimestamps(
    [
      {
        id: 'act-sample-5',
        dayId: day2Id,
        title: tokyoPlaces[5]?.name ?? 'Meiji Jingu Forest',
        description: tokyoPlaces[5]?.description,
        category: 'NATURE',
        slot: 'MORNING',
        startTime: '09:00',
        endTime: '10:15',
        durationMinutes: 75,
        estimatedCostUsd: 0,
        address: tokyoPlaces[5]?.address,
        coordinates: tokyoPlaces[5]?.coordinates,
        rating: tokyoPlaces[5]?.rating,
        sortOrder: 0,
        source: 'MANUAL',
      },
      {
        id: 'act-sample-6',
        dayId: day2Id,
        title: tokyoPlaces[4]?.name ?? 'teamLab Planets',
        description: tokyoPlaces[4]?.description,
        category: 'ATTRACTION',
        slot: 'AFTERNOON',
        startTime: '13:00',
        endTime: '15:00',
        durationMinutes: 120,
        estimatedCostUsd: 32,
        address: tokyoPlaces[4]?.address,
        coordinates: tokyoPlaces[4]?.coordinates,
        rating: tokyoPlaces[4]?.rating,
        sortOrder: 1,
        source: 'MANUAL',
      },
      {
        id: 'act-sample-7',
        dayId: day2Id,
        title: tokyoPlaces[7]?.name ?? 'Ichiran Ramen Shibuya',
        description: tokyoPlaces[7]?.description,
        category: 'RESTAURANT',
        slot: 'EVENING',
        startTime: '18:00',
        endTime: '19:00',
        durationMinutes: 60,
        estimatedCostUsd: 16,
        address: tokyoPlaces[7]?.address,
        coordinates: tokyoPlaces[7]?.coordinates,
        rating: tokyoPlaces[7]?.rating,
        sortOrder: 2,
        source: 'MANUAL',
      },
    ],
    day2Id
  )

  const day3Activities = recalculateSlotTimestamps(
    [
      {
        id: 'act-sample-8',
        dayId: day3Id,
        title: kyotoPlaces[1]?.name ?? 'Fushimi Inari Taisha',
        description: kyotoPlaces[1]?.description,
        category: 'ATTRACTION',
        slot: 'MORNING',
        startTime: '09:00',
        endTime: '11:00',
        durationMinutes: 120,
        estimatedCostUsd: 0,
        address: kyotoPlaces[1]?.address,
        coordinates: kyotoPlaces[1]?.coordinates,
        rating: kyotoPlaces[1]?.rating,
        sortOrder: 0,
        source: 'MANUAL',
      },
      {
        id: 'act-sample-9',
        dayId: day3Id,
        title: kyotoPlaces[4]?.name ?? 'Nishiki Market',
        description: kyotoPlaces[4]?.description,
        category: 'RESTAURANT',
        slot: 'AFTERNOON',
        startTime: '13:00',
        endTime: '14:15',
        durationMinutes: 75,
        estimatedCostUsd: 20,
        address: kyotoPlaces[4]?.address,
        coordinates: kyotoPlaces[4]?.coordinates,
        rating: kyotoPlaces[4]?.rating,
        sortOrder: 1,
        source: 'MANUAL',
      },
    ],
    day3Id
  )

  const now = new Date().toISOString()

  return {
    id: 'trip-sample-japan',
    title: 'Japan Highlights: Tokyo & Kyoto',
    description: 'Culture, neon streets, temples, and unforgettable food across two iconic cities.',
    coverImageUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200',
    startDate: '2027-04-10',
    endDate: '2027-04-12',
    currency: 'USD',
    destinations,
    days: [
      { id: day1Id, dayNumber: 1, date: '2027-04-10', destinationId: destinations[0]?.id, cityLabel: 'Tokyo', notes: 'Pick up Suica card at station arrival.', activities: day1Activities },
      { id: day2Id, dayNumber: 2, date: '2027-04-11', destinationId: destinations[0]?.id, cityLabel: 'Tokyo', activities: day2Activities },
      { id: day3Id, dayNumber: 3, date: '2027-04-12', destinationId: destinations[1]?.id, cityLabel: 'Kyoto', notes: 'Morning Shinkansen bullet train to Kyoto.', activities: day3Activities },
    ],
    packingList: instantiatePackingTemplate(DEFAULT_PACKING_TEMPLATES[0]),
    createdAt: now,
    updatedAt: now,
  }
}
