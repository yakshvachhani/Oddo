'use client'

// ============================================================
// useTrips Hook
// Owner: Dhanvi / Yaksh
// ============================================================

import useSWR from 'swr'
import type {
  Trip,
  CreateTripRequest,
  UpdateTripRequest,
  TripStatus,
} from '@/types'
import {
  listTrips,
  getTrip,
  createTrip as apiCreateTrip,
  updateTrip as apiUpdateTrip,
  deleteTrip as apiDeleteTrip,
  type ListTripsResponse,
} from '@/lib/api/trips'

export function useTrips(status?: TripStatus) {
  const key = status ? `/api/trips?status=${status}` : '/api/trips'

  const { data, error, isLoading, isValidating, mutate } = useSWR<ListTripsResponse>(
    key,
    () => listTrips({ status }),
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  )

  const createTrip = async (input: CreateTripRequest): Promise<Trip> => {
    const newTrip = await apiCreateTrip(input)
    await mutate()
    return newTrip
  }

  const updateTrip = async (tripId: string, input: UpdateTripRequest): Promise<Trip> => {
    const updated = await apiUpdateTrip(tripId, input)
    await mutate()
    return updated
  }

  const deleteTrip = async (tripId: string): Promise<void> => {
    await apiDeleteTrip(tripId)
    await mutate()
  }

  return {
    trips: data?.trips ?? [],
    total: data?.total ?? 0,
    nextCursor: data?.nextCursor ?? null,
    isLoading,
    isValidating,
    error: error as Error | undefined,
    mutate,
    createTrip,
    updateTrip,
    deleteTrip,
  }
}

export function useTripDetail(tripId: string | undefined | null) {
  const key = tripId ? `/api/trips/${tripId}` : null

  const { data, error, isLoading, isValidating, mutate } = useSWR<Trip>(
    key,
    () => getTrip(tripId!),
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  )

  const update = async (input: UpdateTripRequest): Promise<Trip> => {
    if (!tripId) throw new Error('Trip ID is required')
    const updated = await apiUpdateTrip(tripId, input)
    await mutate(updated, false)
    return updated
  }

  const remove = async (): Promise<void> => {
    if (!tripId) throw new Error('Trip ID is required')
    await apiDeleteTrip(tripId)
  }

  return {
    trip: data ?? null,
    isLoading: !!tripId && isLoading,
    isValidating,
    error: error as Error | undefined,
    mutate,
    update,
    remove,
  }
}
