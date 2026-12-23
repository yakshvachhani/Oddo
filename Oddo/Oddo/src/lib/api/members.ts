// ============================================================
// Feature 7: Collaborative Trip Members API Client
// ============================================================

import { apiClient } from './client'
import type {
  TripCollaborationSummary,
  TripInviteInfo,
  TripMemberInfo,
  TripMemberRole,
} from '@/types/collaboration'

export async function getTripMembers(tripId: string): Promise<TripCollaborationSummary> {
  return apiClient<TripCollaborationSummary>(`/api/trips/${tripId}/members`)
}

export async function inviteTripMember(
  tripId: string,
  payload: { email: string; role: Exclude<TripMemberRole, 'OWNER'> }
): Promise<TripInviteInfo> {
  return apiClient<TripInviteInfo>(`/api/trips/${tripId}/members`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateTripMemberRole(
  tripId: string,
  memberId: string,
  role: Exclude<TripMemberRole, 'OWNER'>
): Promise<TripMemberInfo> {
  return apiClient<TripMemberInfo>(`/api/trips/${tripId}/members/${memberId}`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  })
}

export async function removeTripMember(tripId: string, memberId: string): Promise<void> {
  return apiClient<void>(`/api/trips/${tripId}/members/${memberId}`, {
    method: 'DELETE',
  })
}

export async function revokeTripInvite(tripId: string, inviteId: string): Promise<void> {
  return apiClient<void>(`/api/trips/${tripId}/invites/${inviteId}`, {
    method: 'DELETE',
  })
}

export async function getMyPendingInvites(): Promise<{ invites: TripInviteInfo[] }> {
  return apiClient<{ invites: TripInviteInfo[] }>('/api/invites')
}

export async function getInviteByToken(token: string): Promise<TripInviteInfo> {
  return apiClient<TripInviteInfo>(`/api/invites/${encodeURIComponent(token)}`)
}

export async function acceptInvite(token: string): Promise<{ tripId: string; role: TripMemberRole }> {
  return apiClient<{ tripId: string; role: TripMemberRole }>(
    `/api/invites/${encodeURIComponent(token)}/accept`,
    { method: 'POST' }
  )
}

export async function declineInvite(token: string): Promise<{ message: string }> {
  return apiClient<{ message: string }>(
    `/api/invites/${encodeURIComponent(token)}/decline`,
    { method: 'POST' }
  )
}
