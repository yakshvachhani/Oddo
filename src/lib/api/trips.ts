// ============================================================
// Trips API Service
// Owner: Yaksh
// ============================================================

import { apiClient } from './client'
import type {
  Trip,
  CreateTripRequest,
  UpdateTripRequest,
  TripStatus,
} from '@/types'

export interface ListTripsParams {
  status?: TripStatus
  limit?: number
  cursor?: string
}

export interface ListTripsResponse {
  trips: Trip[]
  nextCursor: string | null
  total: number
}

export async function listTrips(params: ListTripsParams = {}): Promise<ListTripsResponse> {
  return apiClient<ListTripsResponse>('/api/trips', { params: params as Record<string, string | number> })
}

export async function getTrip(tripId: string): Promise<Trip> {
  return apiClient<Trip>(`/api/trips/${tripId}`)
}

export async function createTrip(data: CreateTripRequest): Promise<Trip> {
  return apiClient<Trip>('/api/trips', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateTrip(tripId: string, data: UpdateTripRequest): Promise<Trip> {
  return apiClient<Trip>(`/api/trips/${tripId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteTrip(tripId: string): Promise<null> {
  return apiClient<null>(`/api/trips/${tripId}`, {
    method: 'DELETE',
  })
}
