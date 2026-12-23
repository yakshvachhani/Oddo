'use client'

// ============================================================
// Itinerary State Hook — Developer 1
// ============================================================
// Manages multi-trip CRUD, day/activity CRUD, drag-and-drop moves,
// route optimization replacement, AI plan application, and
// reusable packing list templates persisted safely in localStorage.
// ============================================================

import { useCallback, useEffect, useState } from 'react'
import type {
  AIPlannerResponse,
  Destination,
  NearbyPlace,
  PackingCategory,
  PackingListTemplate,
  TimeSlot,
  TripActivity,
  TripPlan,
} from '@/types/trip'
import {
  DEFAULT_PACKING_TEMPLATES,
  applyOptimizedOrderToDay,
  createId,
  createSampleTrip,
  generateDaysForTrip,
  instantiatePackingTemplate,
  moveActivityBetweenDays,
  recalculateSlotTimestamps,
} from './itineraryUtils'

const STORAGE_TRIPS_KEY = 'dev1.tripPlanner.trips.v1'
const STORAGE_TEMPLATES_KEY = 'dev1.tripPlanner.packingTemplates.v1'

export type TripFormInput = {
  title: string
  description?: string
  coverImageUrl?: string
  startDate: string
  endDate: string
  currency: string
  destinations: Destination[]
}

export function useItineraryState() {
  const [trips, setTrips] = useState<TripPlan[]>([])
  const [activeTripId, setActiveTripId] = useState<string | null>(null)
  const [templates, setTemplates] = useState<PackingListTemplate[]>(DEFAULT_PACKING_TEMPLATES)
  const [isHydrated, setIsHydrated] = useState(false)
  const [storageError, setStorageError] = useState<string | null>(null)

  // Hydrate from localStorage on client mount
  useEffect(() => {
    try {
      const rawTrips = window.localStorage.getItem(STORAGE_TRIPS_KEY)
      const parsedTrips: TripPlan[] = rawTrips ? JSON.parse(rawTrips) : []
      if (Array.isArray(parsedTrips) && parsedTrips.length > 0) {
        setTrips(parsedTrips)
        setActiveTripId(parsedTrips[0].id)
      } else {
        const sample = createSampleTrip()
        setTrips([sample])
        setActiveTripId(sample.id)
      }

      const rawTemplates = window.localStorage.getItem(STORAGE_TEMPLATES_KEY)
      if (rawTemplates) {
        const parsedTpl: PackingListTemplate[] = JSON.parse(rawTemplates)
        if (Array.isArray(parsedTpl) && parsedTpl.length > 0) {
          setTemplates(parsedTpl)
        }
      }
    } catch {
      const sample = createSampleTrip()
      setTrips([sample])
      setActiveTripId(sample.id)
      setStorageError('Local storage was unavailable; loaded a fresh sample trip.')
    } finally {
      setIsHydrated(true)
    }
  }, [])

  // Persist trips
  useEffect(() => {
    if (!isHydrated) return
    try {
      window.localStorage.setItem(STORAGE_TRIPS_KEY, JSON.stringify(trips))
    } catch {
      setStorageError('Unable to save changes to browser storage.')
    }
  }, [trips, isHydrated])

  // Persist packing templates
  useEffect(() => {
    if (!isHydrated) return
    try {
      window.localStorage.setItem(STORAGE_TEMPLATES_KEY, JSON.stringify(templates))
    } catch {
      // Non-fatal
    }
  }, [templates, isHydrated])

  const activeTrip = trips.find((t) => t.id === activeTripId) ?? trips[0] ?? null

  const updateActiveTrip = useCallback(
    (updater: (trip: TripPlan) => TripPlan) => {
      if (!activeTrip) return
      const targetId = activeTrip.id
      setTrips((prev) =>
        prev.map((trip) =>
          trip.id === targetId
            ? { ...updater(trip), updatedAt: new Date().toISOString() }
            : trip
        )
      )
    },
    [activeTrip]
  )

  const createTrip = useCallback((input: TripFormInput) => {
    const now = new Date().toISOString()
    const trip: TripPlan = {
      id: createId('trip'),
      title: input.title.trim(),
      description: input.description?.trim() || undefined,
      coverImageUrl: input.coverImageUrl?.trim() || input.destinations[0]?.coverImageUrl,
      startDate: input.startDate,
      endDate: input.endDate,
      currency: input.currency || 'USD',
      destinations: input.destinations,
      days: generateDaysForTrip(input.startDate, input.endDate, input.destinations),
      packingList: { items: [], updatedAt: now },
      createdAt: now,
      updatedAt: now,
    }
    setTrips((prev) => [trip, ...prev])
    setActiveTripId(trip.id)
    return trip
  }, [])

  const editTrip = useCallback((tripId: string, input: TripFormInput) => {
    setTrips((prev) =>
      prev.map((trip) => {
        if (trip.id !== tripId) return trip
        return {
          ...trip,
          title: input.title.trim(),
          description: input.description?.trim() || undefined,
          coverImageUrl: input.coverImageUrl?.trim() || undefined,
          startDate: input.startDate,
          endDate: input.endDate,
          currency: input.currency || trip.currency,
          destinations: input.destinations,
          days: generateDaysForTrip(input.startDate, input.endDate, input.destinations, trip.days),
          updatedAt: new Date().toISOString(),
        }
      })
    )
  }, [])

  const deleteTrip = useCallback((tripId: string) => {
    setTrips((prev) => {
      const next = prev.filter((t) => t.id !== tripId)
      if (activeTripId === tripId) {
        setActiveTripId(next[0]?.id ?? null)
      }
      return next
    })
  }, [activeTripId])

  const upsertActivity = useCallback(
    (dayId: string, activity: Omit<TripActivity, 'id' | 'dayId' | 'sortOrder'> & { id?: string }) => {
      updateActiveTrip((trip) => ({
        ...trip,
        days: trip.days.map((day) => {
          if (day.id !== dayId) return day
          const exists = activity.id ? day.activities.some((a) => a.id === activity.id) : false
          const nextActivities = exists
            ? day.activities.map((a) =>
                a.id === activity.id ? { ...a, ...activity, dayId } : a
              )
            : [
                ...day.activities,
                {
                  ...activity,
                  id: activity.id ?? createId('act'),
                  dayId,
                  sortOrder: day.activities.length,
                },
              ]
          return {
            ...day,
            activities: recalculateSlotTimestamps(nextActivities, dayId),
          }
        }),
      }))
    },
    [updateActiveTrip]
  )

  const deleteActivity = useCallback(
    (dayId: string, activityId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        days: trip.days.map((day) => {
          if (day.id !== dayId) return day
          return {
            ...day,
            activities: recalculateSlotTimestamps(
              day.activities.filter((a) => a.id !== activityId),
              dayId
            ),
          }
        }),
      }))
    },
    [updateActiveTrip]
  )

  const moveActivity = useCallback(
    (params: {
      activityId: string
      sourceDayId: string
      targetDayId: string
      targetSlot: TimeSlot
      targetIndex?: number
    }) => {
      updateActiveTrip((trip) => ({
        ...trip,
        days: moveActivityBetweenDays(trip.days, params),
      }))
    },
    [updateActiveTrip]
  )

  const addNearbyPlaceToDay = useCallback(
    (dayId: string, place: NearbyPlace, slot: TimeSlot = 'AFTERNOON') => {
      upsertActivity(dayId, {
        title: place.name,
        description: place.description,
        category: place.category,
        slot,
        startTime: slot === 'MORNING' ? '09:00' : slot === 'AFTERNOON' ? '13:30' : '18:30',
        endTime: slot === 'MORNING' ? '10:30' : slot === 'AFTERNOON' ? '15:00' : '20:00',
        durationMinutes: place.suggestedDurationMinutes || 90,
        estimatedCostUsd: place.estimatedCostUsd,
        address: place.address,
        coordinates: place.coordinates,
        rating: place.rating,
        source: 'NEARBY',
      })
    },
    [upsertActivity]
  )

  const replaceDayWithOptimizedOrder = useCallback(
    (dayId: string, orderedActivities: TripActivity[]) => {
      updateActiveTrip((trip) => ({
        ...trip,
        days: trip.days.map((day) =>
          day.id === dayId ? applyOptimizedOrderToDay(day, orderedActivities) : day
        ),
      }))
    },
    [updateActiveTrip]
  )

  const applyAIPlanToTrip = useCallback(
    (plan: AIPlannerResponse, mode: 'APPEND' | 'REPLACE' = 'REPLACE') => {
      updateActiveTrip((trip) => {
        const nextDays = [...trip.days]

        // Ensure trip has enough days to hold the generated plan
        while (nextDays.length < plan.days.length) {
          const dayNumber = nextDays.length + 1
          const baseDate = new Date(`${trip.startDate}T00:00:00Z`)
          baseDate.setUTCDate(baseDate.getUTCDate() + dayNumber - 1)
          nextDays.push({
            id: createId(`day-${dayNumber}`),
            dayNumber,
            date: baseDate.toISOString().split('T')[0],
            cityLabel: plan.days[dayNumber - 1]?.cityLabel,
            activities: [],
          })
        }

        const mergedDays = nextDays.map((day, idx) => {
          const aiDay = plan.days[idx]
          if (!aiDay) return day

          const generated: TripActivity[] = aiDay.activities.map((a, aIdx) => ({
            id: createId('ai-item'),
            dayId: day.id,
            title: a.title,
            description: a.description,
            category: a.category,
            slot: a.slot,
            startTime: a.startTime,
            endTime: a.endTime,
            durationMinutes: a.durationMinutes,
            estimatedCostUsd: a.estimatedCostUsd,
            coordinates: a.coordinates,
            address: a.address,
            sortOrder: aIdx,
            source: 'AI',
          }))

          const combined =
            mode === 'REPLACE' ? generated : [...day.activities, ...generated]

          return {
            ...day,
            cityLabel: aiDay.cityLabel || day.cityLabel,
            notes: day.notes || `Theme: ${aiDay.theme}`,
            activities: recalculateSlotTimestamps(combined, day.id),
          }
        })

        return {
          ...trip,
          days: mergedDays,
          endDate: mergedDays[mergedDays.length - 1]?.date ?? trip.endDate,
        }
      })
    },
    [updateActiveTrip]
  )

  // ── Packing List Actions ───────────────────────────────────

  const addPackingItem = useCallback(
    (label: string, category: PackingCategory, quantity = 1) => {
      const trimmed = label.trim()
      if (!trimmed) return
      updateActiveTrip((trip) => ({
        ...trip,
        packingList: {
          ...trip.packingList,
          updatedAt: new Date().toISOString(),
          items: [
            ...trip.packingList.items,
            {
              id: createId('pack'),
              label: trimmed,
              category,
              quantity: Math.max(1, quantity),
              packed: false,
            },
          ],
        },
      }))
    },
    [updateActiveTrip]
  )

  const togglePackingItem = useCallback(
    (itemId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        packingList: {
          ...trip.packingList,
          updatedAt: new Date().toISOString(),
          items: trip.packingList.items.map((item) =>
            item.id === itemId ? { ...item, packed: !item.packed } : item
          ),
        },
      }))
    },
    [updateActiveTrip]
  )

  const removePackingItem = useCallback(
    (itemId: string) => {
      updateActiveTrip((trip) => ({
        ...trip,
        packingList: {
          ...trip.packingList,
          updatedAt: new Date().toISOString(),
          items: trip.packingList.items.filter((item) => item.id !== itemId),
        },
      }))
    },
    [updateActiveTrip]
  )

  const savePackingTemplate = useCallback(
    (name: string, description?: string) => {
      if (!activeTrip || !name.trim() || activeTrip.packingList.items.length === 0) return
      const tpl: PackingListTemplate = {
        id: createId('tpl'),
        name: name.trim(),
        description: description?.trim() || undefined,
        createdAt: new Date().toISOString(),
        items: activeTrip.packingList.items.map(({ id: _id, packed: _packed, ...rest }) => rest),
      }
      setTemplates((prev) => [tpl, ...prev])
    },
    [activeTrip]
  )

  const applyPackingTemplate = useCallback(
    (templateId: string) => {
      const tpl = templates.find((t) => t.id === templateId)
      if (!tpl) return
      updateActiveTrip((trip) => ({
        ...trip,
        packingList: instantiatePackingTemplate(tpl),
      }))
    },
    [templates, updateActiveTrip]
  )

  const deletePackingTemplate = useCallback((templateId: string) => {
    setTemplates((prev) => prev.filter((t) => t.id !== templateId))
  }, [])

  return {
    trips,
    activeTrip,
    activeTripId: activeTrip?.id ?? null,
    setActiveTripId,
    templates,
    isHydrated,
    storageError,
    dismissStorageError: () => setStorageError(null),
    createTrip,
    editTrip,
    deleteTrip,
    upsertActivity,
    deleteActivity,
    moveActivity,
    addNearbyPlaceToDay,
    replaceDayWithOptimizedOrder,
    applyAIPlanToTrip,
    addPackingItem,
    togglePackingItem,
    removePackingItem,
    savePackingTemplate,
    applyPackingTemplate,
    deletePackingTemplate,
  }
}
