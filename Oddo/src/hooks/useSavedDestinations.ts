'use client'

// ============================================================
// useSavedDestinations Hook
// Owner: Yaksh
// ============================================================

import useSWR from 'swr'
import type { SavedDestination } from '@/types'
import {
  getSavedDestinations,
  saveDestination as apiSaveDestination,
  removeSavedDestination as apiRemoveSavedDestination,
  type SavedDestinationsResponse,
} from '@/lib/api/saved-destinations'

export function useSavedDestinations() {
  const { data, error, isLoading, isValidating, mutate } = useSWR<SavedDestinationsResponse>(
    '/api/saved-destinations',
    getSavedDestinations,
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  )

  const save = async (cityId: string): Promise<SavedDestination> => {
    const saved = await apiSaveDestination(cityId)
    await mutate()
    return saved
  }

  const remove = async (cityId: string): Promise<void> => {
    await apiRemoveSavedDestination(cityId)
    await mutate()
  }

  const isSaved = (cityId: string): boolean => {
    return (data?.savedDestinations ?? []).some((s) => s.cityId === cityId)
  }

  return {
    savedDestinations: data?.savedDestinations ?? [],
    total: data?.total ?? 0,
    isLoading,
    isValidating,
    error: error as Error | undefined,
    mutate,
    save,
    remove,
    isSaved,
  }
}
