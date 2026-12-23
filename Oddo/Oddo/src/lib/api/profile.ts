// ============================================================
// Profile API Service
// Owner: Yaksh
// ============================================================

import { apiClient } from './client'
import type { UserProfile, UpdateProfileRequest } from '@/types'

export async function getProfile(): Promise<UserProfile> {
  return apiClient<UserProfile>('/api/users/me')
}

export async function updateProfile(data: UpdateProfileRequest): Promise<UserProfile> {
  return apiClient<UserProfile>('/api/users/me', {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteAccount(): Promise<{ message: string }> {
  return apiClient<{ message: string }>('/api/users/me', {
    method: 'DELETE',
  })
}
