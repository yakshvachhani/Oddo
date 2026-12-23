'use client'

// ============================================================
// useItinerary Hook
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import useSWR from 'swr'
import type {
  ApiResponse,
  ItineraryDay,
  ItineraryItem,
  CreateItineraryItemRequest,
  UpdateItineraryItemRequest,
  UpdateItineraryDayRequest,
} from '@/types'

const fetcher = async (url: string) => {
  const res = await fetch(url)
  const json: ApiResponse<{ tripId: string; days: ItineraryDay[] }> = await res.json()
  if (!res.ok || json.error) {
    throw new Error(json.error || 'Failed to fetch itinerary')
  }
  return json.data
}

export function useItinerary(tripId: string | undefined | null) {
  const url = tripId ? `/api/trips/${tripId}/itinerary` : null
  const { data, error, isLoading, mutate } = useSWR(url, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
  })

  /**
   * Add a new itinerary item to a specific day
   */
  const addItem = async (dayId: string, itemData: CreateItineraryItemRequest): Promise<ItineraryItem> => {
    if (!tripId) throw new Error('Trip ID is required')

    const res = await fetch(`/api/trips/${tripId}/itinerary/days/${dayId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemData),
    })

    const json: ApiResponse<ItineraryItem> = await res.json()
    if (!res.ok || json.error || !json.data) {
      throw new Error(json.error || 'Failed to add item')
    }

    // Refresh itinerary cache
    await mutate()
    return json.data
  }

  /**
   * Update an existing itinerary item
   */
  const updateItem = async (
    dayId: string,
    itemId: string,
    updates: UpdateItineraryItemRequest
  ): Promise<ItineraryItem> => {
    if (!tripId) throw new Error('Trip ID is required')

    const res = await fetch(`/api/trips/${tripId}/itinerary/days/${dayId}/items/${itemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    })

    const json: ApiResponse<ItineraryItem> = await res.json()
    if (!res.ok || json.error || !json.data) {
      throw new Error(json.error || 'Failed to update item')
    }

    await mutate()
    return json.data
  }

  /**
   * Delete an itinerary item
   */
  const deleteItem = async (dayId: string, itemId: string): Promise<void> => {
    if (!tripId) throw new Error('Trip ID is required')

    const res = await fetch(`/api/trips/${tripId}/itinerary/days/${dayId}/items/${itemId}`, {
      method: 'DELETE',
    })

    const json: ApiResponse<null> = await res.json()
    if (!res.ok || json.error) {
      throw new Error(json.error || 'Failed to delete item')
    }

    await mutate()
  }

  /**
   * Update day properties (e.g. assigned city or notes)
   */
  const updateDay = async (dayId: string, updates: UpdateItineraryDayRequest): Promise<void> => {
    if (!tripId) throw new Error('Trip ID is required')

    const res = await fetch(`/api/trips/${tripId}/itinerary/days/${dayId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    })

    const json: ApiResponse<unknown> = await res.json()
    if (!res.ok || json.error) {
      throw new Error(json.error || 'Failed to update day')
    }

    await mutate()
  }

  /**
   * Reorder items within a day by updating sortOrder of affected items
   */
  const reorderItems = async (dayId: string, reorderedItems: ItineraryItem[]): Promise<void> => {
    if (!tripId) throw new Error('Trip ID is required')

    // Optimistically mutate local data
    if (data?.days) {
      const updatedDays = data.days.map((day) => {
        if (day.id === dayId) {
          return {
            ...day,
            items: reorderedItems.map((it, idx) => ({ ...it, sortOrder: idx })),
          }
        }
        return day
      })
      mutate({ ...data, days: updatedDays }, false)
    }

    // Persist each changed item's sortOrder
    const updatePromises = reorderedItems.map((item, index) => {
      if (item.sortOrder !== index) {
        return fetch(`/api/trips/${tripId}/itinerary/days/${dayId}/items/${item.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sortOrder: index }),
        })
      }
      return Promise.resolve()
    })

    await Promise.all(updatePromises)
    await mutate()
  }

  return {
    days: data?.days ?? [],
    tripId: data?.tripId ?? tripId,
    isLoading,
    isError: !!error,
    error: error ? (error instanceof Error ? error.message : 'Error loading itinerary') : null,
    mutate,
    addItem,
    updateItem,
    deleteItem,
    updateDay,
    reorderItems,
  }
}
