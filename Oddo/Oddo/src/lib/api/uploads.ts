// ============================================================
// Feature 8: Image Upload API Client (Avatar & Trip Cover)
// ============================================================

import type { ApiResponse, Trip, UserProfile } from '@/types'
import { ApiClientError } from './client'

export async function uploadAvatarFile(
  file: File
): Promise<{ url: string; path: string; profile: UserProfile }> {
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch('/api/uploads/avatar', {
    method: 'POST',
    body: formData,
  })
  const json: ApiResponse<{ url: string; path: string; profile: UserProfile }> = await res.json()
  if (!res.ok || json.error || !json.data) {
    throw new ApiClientError(json.error || 'Failed to upload avatar', res.status)
  }
  return json.data
}

export async function uploadTripCoverFile(
  tripId: string,
  file: File
): Promise<{ url: string; path: string; trip: Trip }> {
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch(`/api/trips/${tripId}/cover`, {
    method: 'POST',
    body: formData,
  })
  const json: ApiResponse<{ url: string; path: string; trip: Trip }> = await res.json()
  if (!res.ok || json.error || !json.data) {
    throw new ApiClientError(json.error || 'Failed to upload cover image', res.status)
  }
  return json.data
}

export async function removeTripCoverImage(tripId: string): Promise<{ trip: Trip }> {
  const res = await fetch(`/api/trips/${tripId}/cover`, {
    method: 'DELETE',
  })
  const json: ApiResponse<{ trip: Trip }> = await res.json()
  if (!res.ok || json.error || !json.data) {
    throw new ApiClientError(json.error || 'Failed to remove cover image', res.status)
  }
  return json.data
}
