'use client'

import useSWR from 'swr'
import type { Activity, ActivityCategory, ApiResponse } from '@/types'

const fetcher = async (url: string) => {
  const res = await fetch(url)
  const json: ApiResponse<any> = await res.json()
  if (!res.ok || json.error) {
    throw new Error(json.error || `HTTP error ${res.status}`)
  }
  return json.data
}

export interface UseActivitiesOptions {
  query?: string
  category?: ActivityCategory | 'ALL' | ''
  cityId?: string
  limit?: number
  cursor?: string
}

export interface ActivitiesResponseData {
  activities: Activity[]
  nextCursor: string | null
  total: number
}

/**
 * Hook to fetch activities within a specific city
 */
export function useCityActivities(
  cityId: string | null | undefined,
  options: Omit<UseActivitiesOptions, 'cityId'> = {}
) {
  const { query, category, limit = 50, cursor } = options

  const params = new URLSearchParams()
  if (query && query.trim()) params.set('q', query.trim())
  if (category && category !== 'ALL') params.set('category', category)
  if (limit) params.set('limit', limit.toString())
  if (cursor) params.set('cursor', cursor)

  const queryString = params.toString()
  const key = cityId
    ? `/api/cities/${cityId}/activities${queryString ? `?${queryString}` : ''}`
    : null

  const { data, error, isLoading, isValidating, mutate } = useSWR<ActivitiesResponseData>(
    key,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  )

  return {
    activities: data?.activities ?? [],
    total: data?.total ?? 0,
    nextCursor: data?.nextCursor ?? null,
    isLoading: !!cityId && isLoading,
    isValidating,
    error: error as Error | undefined,
    mutate,
  }
}

/**
 * Hook to globally search activities across all cities or specific city
 */
export function useSearchActivities(options: UseActivitiesOptions = {}) {
  const { query, category, cityId, limit = 50, cursor } = options

  const params = new URLSearchParams()
  if (query && query.trim()) params.set('q', query.trim())
  if (category && category !== 'ALL') params.set('category', category)
  if (cityId && cityId.trim()) params.set('cityId', cityId.trim())
  if (limit) params.set('limit', limit.toString())
  if (cursor) params.set('cursor', cursor)

  const queryString = params.toString()
  const key = `/api/activities${queryString ? `?${queryString}` : ''}`

  const { data, error, isLoading, isValidating, mutate } = useSWR<ActivitiesResponseData>(
    key,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  )

  return {
    activities: data?.activities ?? [],
    total: data?.total ?? 0,
    nextCursor: data?.nextCursor ?? null,
    isLoading,
    isValidating,
    error: error as Error | undefined,
    mutate,
  }
}
