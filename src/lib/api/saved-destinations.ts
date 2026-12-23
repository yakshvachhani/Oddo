// ============================================================
// Saved Destinations API Service
// Owner: Yaksh
// ============================================================

import { apiClient } from './client'
import type { SavedDestination } from '@/types'

export interface SavedDestinationsResponse {
  savedDestinations: SavedDestination[]
  total: number
}

export async function getSavedDestinations(): Promise<SavedDestinationsResponse> {
  return apiClient<SavedDestinationsResponse>('/api/saved-destinations')
}

export async function saveDestination(cityId: string): Promise<SavedDestination> {
  return apiClient<SavedDestination>('/api/saved-destinations', {
    method: 'POST',
    body: JSON.stringify({ cityId }),
  })
}

export async function removeSavedDestination(cityId: string): Promise<{ message: string }> {
  return apiClient<{ message: string }>(`/api/saved-destinations/${cityId}`, {
    method: 'DELETE',
  })
}

export async function checkIsDestinationSaved(cityId: string): Promise<boolean> {
  const result = await apiClient<{ isSaved: boolean }>(`/api/saved-destinations/${cityId}`)
  return result.isSaved
}
