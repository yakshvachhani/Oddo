'use client'

// ============================================================
// useProfile Hook
// Owner: Dhanvi / Yaksh
// ============================================================

import useSWR from 'swr'
import type { UserProfile, UpdateProfileRequest } from '@/types'
import {
  getProfile,
  updateProfile as apiUpdateProfile,
  deleteAccount as apiDeleteAccount,
} from '@/lib/api/profile'

export function useProfile() {
  const { data, error, isLoading, isValidating, mutate } = useSWR<UserProfile>(
    '/api/users/me',
    getProfile,
    {
      revalidateOnFocus: false,
      dedupingInterval: 10000,
    }
  )

  const update = async (input: UpdateProfileRequest): Promise<UserProfile> => {
    const updated = await apiUpdateProfile(input)
    await mutate(updated, false)
    return updated
  }

  const deleteUserAccount = async (): Promise<void> => {
    await apiDeleteAccount()
    await mutate(undefined, false)
  }

  return {
    profile: data ?? null,
    isLoading,
    isValidating,
    error: error as Error | undefined,
    mutate,
    update,
    deleteUserAccount,
  }
}
