// ============================================================
// Cities API Service
// Owner: Yaksh
// ============================================================

import { apiClient } from './client'
import type { City, Activity, ActivityCategory } from '@/types'

export interface SearchCitiesParams {
  q?: string
  country?: string
  limit?: number
  cursor?: string
}

export interface SearchCitiesResponse {
  cities: City[]
  nextCursor: string | null
  total: number
}

export interface CityActivitiesParams {
  q?: string
  category?: ActivityCategory | string
  limit?: number
  cursor?: string
}

export interface CityActivitiesResponse {
  activities: Activity[]
  nextCursor: string | null
  total: number
}

export async function searchCities(params: SearchCitiesParams = {}): Promise<SearchCitiesResponse> {
  return apiClient<SearchCitiesResponse>('/api/cities', {
    params: params as Record<string, string | number>,
  })
}

export async function getCityDetail(cityId: string): Promise<City> {
  return apiClient<City>(`/api/cities/${cityId}`)
}

export async function getCityActivities(
  cityId: string,
  params: CityActivitiesParams = {}
): Promise<CityActivitiesResponse> {
  return apiClient<CityActivitiesResponse>(`/api/cities/${cityId}/activities`, {
    params: params as Record<string, string | number>,
  })
}
