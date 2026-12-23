// ============================================================
// Activities API Service
// Owner: Yaksh
// ============================================================

import { apiClient } from './client'
import type { Activity, ActivityCategory } from '@/types'

export interface SearchActivitiesParams {
  q?: string
  cityId?: string
  category?: ActivityCategory | string
  limit?: number
  cursor?: string
}

export interface SearchActivitiesResponse {
  activities: Activity[]
  nextCursor: string | null
  total: number
}

export async function searchActivities(
  params: SearchActivitiesParams = {}
): Promise<SearchActivitiesResponse> {
  return apiClient<SearchActivitiesResponse>('/api/activities', {
    params: params as Record<string, string | number>,
  })
}
