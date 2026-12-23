// ============================================================
// Sharing API Service
// Owner: Yaksh
// ============================================================

import { apiClient } from './client'
import type { PublicTripView, Trip } from '@/types'

export interface CreateShareLinkResponse {
  id: string
  tripId: string
  shareToken: string
  shareUrl: string
  isActive: boolean
  createdAt: string
  expiresAt: string | null
}

export async function createShareLink(tripId: string): Promise<CreateShareLinkResponse> {
  return apiClient<CreateShareLinkResponse>(`/api/trips/${tripId}/share`, {
    method: 'POST',
  })
}

export async function revokeShareLink(tripId: string): Promise<{ message: string }> {
  return apiClient<{ message: string }>(`/api/trips/${tripId}/share`, {
    method: 'DELETE',
  })
}

export async function getPublicTrip(shareToken: string): Promise<PublicTripView> {
  return apiClient<PublicTripView>(`/api/share/${shareToken}`)
}

export async function copySharedTrip(shareToken: string): Promise<Trip> {
  return apiClient<Trip>(`/api/share/${shareToken}/copy`, {
    method: 'POST',
  })
}
