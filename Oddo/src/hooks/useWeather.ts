'use client'

// ============================================================
// Feature 9: useTripWeather Hook
// ============================================================

import useSWR from 'swr'
import { getTripWeather } from '@/lib/api/weather'

export function useTripWeather(tripId: string | undefined | null, enabled = true) {
  const key = enabled && tripId ? ['trip-weather', tripId] : null

  const { data, error, isLoading, mutate } = useSWR(
    key,
    () => getTripWeather(tripId!),
    {
      revalidateOnFocus: false,
      dedupingInterval: 10 * 60 * 1000, // 10 minutes
      shouldRetryOnError: false,
    }
  )

  return {
    weatherByDayId: data?.byDayId ?? {},
    isLoading,
    isError: !!error,
    mutate,
  }
}
