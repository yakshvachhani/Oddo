// ============================================================
// Feature 9: Weather API Client
// ============================================================

import { apiClient } from './client'
import type { DayWeather, TripWeatherResponse } from '@/types/weather'

export async function getPointWeather(
  lat: number,
  lon: number,
  date: string
): Promise<DayWeather> {
  return apiClient<DayWeather>('/api/weather', {
    params: { lat, lon, date },
  })
}

export async function getTripWeather(tripId: string): Promise<TripWeatherResponse> {
  return apiClient<TripWeatherResponse>(`/api/trips/${tripId}/weather`)
}
