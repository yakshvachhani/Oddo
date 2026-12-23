// ============================================================
// Itinerary API Service
// Owner: Yaksh
// ============================================================

import { apiClient } from './client'
import type {
  ItineraryDay,
  ItineraryItem,
  CreateItineraryItemRequest,
  UpdateItineraryItemRequest,
  UpdateItineraryDayRequest,
} from '@/types'

export interface GetItineraryResponse {
  tripId: string
  days: ItineraryDay[]
}

export async function getItinerary(tripId: string): Promise<GetItineraryResponse> {
  return apiClient<GetItineraryResponse>(`/api/trips/${tripId}/itinerary`)
}

export async function updateItineraryDay(
  tripId: string,
  dayId: string,
  data: UpdateItineraryDayRequest
): Promise<ItineraryDay> {
  return apiClient<ItineraryDay>(`/api/trips/${tripId}/itinerary/days/${dayId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteItineraryDay(tripId: string, dayId: string): Promise<null> {
  return apiClient<null>(`/api/trips/${tripId}/itinerary/days/${dayId}`, {
    method: 'DELETE',
  })
}

export async function listDayItems(
  tripId: string,
  dayId: string
): Promise<{ items: ItineraryItem[] }> {
  return apiClient<{ items: ItineraryItem[] }>(
    `/api/trips/${tripId}/itinerary/days/${dayId}/items`
  )
}

export async function addItineraryItem(
  tripId: string,
  dayId: string,
  data: CreateItineraryItemRequest
): Promise<ItineraryItem> {
  return apiClient<ItineraryItem>(
    `/api/trips/${tripId}/itinerary/days/${dayId}/items`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  )
}

export async function updateItineraryItem(
  tripId: string,
  dayId: string,
  itemId: string,
  data: UpdateItineraryItemRequest
): Promise<ItineraryItem> {
  return apiClient<ItineraryItem>(
    `/api/trips/${tripId}/itinerary/days/${dayId}/items/${itemId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(data),
    }
  )
}

export async function deleteItineraryItem(
  tripId: string,
  dayId: string,
  itemId: string
): Promise<null> {
  return apiClient<null>(
    `/api/trips/${tripId}/itinerary/days/${dayId}/items/${itemId}`,
    {
      method: 'DELETE',
    }
  )
}
