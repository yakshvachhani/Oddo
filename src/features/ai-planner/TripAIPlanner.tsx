'use client'

// ============================================================
// TripAIPlanner — connects AIPlannerPanel to a real trip.
// "Add to Day" / "Append" / "Replace" write itinerary items via the
// itinerary items API, then refresh the shared itinerary cache.
// ============================================================

import React from 'react'
import type { ItineraryDay } from '@/types'
import type { AIPlannerResponse, AISuggestedActivity } from '@/types/trip'
import { apiClient } from '@/lib/api/client'
import { useItinerary } from '@/hooks/useItinerary'
import { Spinner } from '@/components/ui/Spinner'
import { AIPlannerPanel } from './AIPlannerPanel'
import { aiActivityToItemRequest } from './aiToItinerary'

interface TripAIPlannerProps {
  tripId: string
  currency: string
}

export function TripAIPlanner({ tripId, currency }: TripAIPlannerProps) {
  const { days, isLoading, mutate } = useItinerary(tripId)

  const itemsUrl = (dayId: string) => `/api/trips/${tripId}/itinerary/days/${dayId}/items`

  const dayFor = (dayNumber: number): ItineraryDay => {
    const day = days.find((d) => d.dayNumber === dayNumber)
    if (!day) {
      throw new Error(
        `This trip has ${days.length} day${days.length === 1 ? '' : 's'}; there is no Day ${dayNumber}.`
      )
    }
    return day
  }

  const nextSortOrder = (day: ItineraryDay) =>
    day.items.reduce((max, item) => Math.max(max, item.sortOrder + 1), 0)

  const handleAddSingle = async (dayNumber: number, act: AISuggestedActivity) => {
    const day = dayFor(dayNumber)
    await apiClient(itemsUrl(day.id), {
      method: 'POST',
      body: JSON.stringify(aiActivityToItemRequest(act, currency, nextSortOrder(day))),
    })
    await mutate()
  }

  const handleApplyPlan = async (plan: AIPlannerResponse, mode: 'APPEND' | 'REPLACE') => {
    const targets = plan.days
      .map((planDay) => ({ planDay, day: days.find((d) => d.dayNumber === planDay.dayNumber) }))
      .filter((t): t is { planDay: typeof t.planDay; day: ItineraryDay } => Boolean(t.day))
    if (targets.length === 0) throw new Error('None of the plan days exist on this trip.')

    if (mode === 'REPLACE') {
      const existing = targets.reduce((n, t) => n + t.day.items.length, 0)
      if (
        existing > 0 &&
        !window.confirm(
          `Replace ${existing} existing item${existing === 1 ? '' : 's'} on Days ${targets
            .map((t) => t.planDay.dayNumber)
            .join(', ')}? Linked budget entries are removed too.`
        )
      ) {
        return 'Nothing changed.'
      }
    }

    // One request, one DB transaction: a failure leaves every day untouched.
    // Sort orders are assigned server-side.
    let added = 0
    try {
      const result = await apiClient<{ added: number }>(`/api/trips/${tripId}/itinerary/apply-plan`, {
        method: 'POST',
        body: JSON.stringify({
          mode,
          days: targets.map(({ planDay }) => ({
            dayNumber: planDay.dayNumber,
            items: planDay.activities.map((act) => aiActivityToItemRequest(act, currency, 0)),
          })),
        }),
      })
      added = result.added
    } finally {
      await mutate()
    }

    const skipped = plan.days.length - targets.length
    return `Added ${added} activities to ${targets.length} day${targets.length === 1 ? '' : 's'}${
      skipped > 0 ? ` (${skipped} plan day${skipped === 1 ? '' : 's'} beyond the trip length skipped)` : ''
    }.`
  }

  if (isLoading) {
    return (
      <div className="py-10 text-center">
        <Spinner size="md" label="Loading itinerary..." />
      </div>
    )
  }

  const cityNames = Array.from(
    new Set(days.map((d) => d.city?.name).filter((n): n is string => Boolean(n)))
  )

  return (
    <AIPlannerPanel
      tripId={tripId}
      defaultDestinations={cityNames}
      defaultDurationDays={Math.max(1, Math.min(14, days.length || 3))}
      onApplyPlan={handleApplyPlan}
      onAddSingleActivity={handleAddSingle}
    />
  )
}
