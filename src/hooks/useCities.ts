'use client'

import useSWR from 'swr'
import type { City, ApiResponse } from '@/types'

const fetcher = async (url: string) => {
  const res = await fetch(url)
  const json: ApiResponse<any> = await res.json()
  if (!res.ok || json.error) {
    throw new Error(json.error || `HTTP error ${res.status}`)
  }
  return json.data
}

export interface UseCitiesOptions {
  query?: string
  country?: string
  limit?: number
  cursor?: string
}

export interface CitiesResponseData {
  cities: City[]
  nextCursor: string | null
  total: number
}

/**
 * Hook to search and list cities with filtering and pagination
 */
export function useCities(options: UseCitiesOptions = {}) {
  const { query, country, limit = 50, cursor } = options

  const params = new URLSearchParams()
  if (query && query.trim()) params.set('q', query.trim())
  if (country && country.trim()) params.set('country', country.trim())
  if (limit) params.set('limit', limit.toString())
  if (cursor) params.set('cursor', cursor)

  const queryString = params.toString()
  const key = `/api/cities${queryString ? `?${queryString}` : ''}`

  const { data, error, isLoading, isValidating, mutate } = useSWR<CitiesResponseData>(
    key,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  )

  return {
    cities: data?.cities ?? [],
    total: data?.total ?? 0,
    nextCursor: data?.nextCursor ?? null,
    isLoading,
    isValidating,
    error: error as Error | undefined,
    mutate,
  }
}

/**
 * Hook to fetch a single city's details by cityId
 */
export function useCityDetail(cityId: string | null | undefined) {
  const key = cityId ? `/api/cities/${cityId}` : null

  const { data, error, isLoading, isValidating, mutate } = useSWR<City>(
    key,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 10000,
    }
  )

  return {
    city: data ?? null,
    isLoading: !!cityId && isLoading,
    isValidating,
    error: error as Error | undefined,
    mutate,
  }
}
