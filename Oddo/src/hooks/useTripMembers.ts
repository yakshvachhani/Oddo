'use client'

// ============================================================
// Feature 7: useTripMembers Hook
// ============================================================

import useSWR from 'swr'
import {
  getTripMembers,
  inviteTripMember,
  updateTripMemberRole,
  removeTripMember,
  revokeTripInvite,
  getMyPendingInvites,
} from '@/lib/api/members'
import type { TripMemberRole } from '@/types/collaboration'

export function useTripMembers(tripId: string | undefined | null, enabled = true) {
  const key = enabled && tripId ? ['trip-members', tripId] : null

  const { data, error, isLoading, mutate } = useSWR(
    key,
    () => getTripMembers(tripId!),
    { revalidateOnFocus: false }
  )

  const invite = async (email: string, role: Exclude<TripMemberRole, 'OWNER'>) => {
    if (!tripId) throw new Error('Trip ID is required')
    const created = await inviteTripMember(tripId, { email, role })
    await mutate()
    return created
  }

  const updateRole = async (memberId: string, role: Exclude<TripMemberRole, 'OWNER'>) => {
    if (!tripId) throw new Error('Trip ID is required')
    const updated = await updateTripMemberRole(tripId, memberId, role)
    await mutate()
    return updated
  }

  const remove = async (memberId: string) => {
    if (!tripId) throw new Error('Trip ID is required')
    await removeTripMember(tripId, memberId)
    await mutate()
  }

  const revokeInvite = async (inviteId: string) => {
    if (!tripId) throw new Error('Trip ID is required')
    await revokeTripInvite(tripId, inviteId)
    await mutate()
  }

  return {
    owner: data?.owner ?? null,
    members: data?.members ?? [],
    pendingInvites: data?.pendingInvites ?? [],
    currentUserRole: data?.currentUserRole ?? null,
    isLoading,
    isError: !!error,
    error: error instanceof Error ? error.message : null,
    mutate,
    invite,
    updateRole,
    remove,
    revokeInvite,
  }
}

export function usePendingInvites() {
  const { data, error, isLoading, mutate } = useSWR(
    'my-pending-invites',
    getMyPendingInvites,
    { revalidateOnFocus: false }
  )

  return {
    invites: data?.invites ?? [],
    isLoading,
    isError: !!error,
    mutate,
  }
}
