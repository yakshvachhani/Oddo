// ============================================================
// Feature 7: Collaborative Trip Members — Shared Types
// ============================================================

export type TripMemberRole = 'OWNER' | 'EDITOR' | 'VIEWER'
export type TripInviteStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REVOKED'

export type TripMemberInfo = {
  id: string
  tripId: string
  userId: string
  role: TripMemberRole
  joinedAt: string
  user: {
    id: string
    email: string
    fullName: string | null
    avatarUrl: string | null
  }
}

export type TripInviteInfo = {
  id: string
  tripId: string
  email: string
  role: Exclude<TripMemberRole, 'OWNER'>
  status: TripInviteStatus
  token: string
  inviteUrl: string
  expiresAt: string
  createdAt: string
  acceptedAt: string | null
  invitedBy: {
    id: string
    fullName: string | null
    email: string
  }
  trip?: {
    id: string
    title: string
    startDate: string
    endDate: string
    coverImageUrl: string | null
  }
}

export type TripCollaborationSummary = {
  tripId: string
  owner: {
    id: string
    email: string
    fullName: string | null
    avatarUrl: string | null
  }
  members: TripMemberInfo[]
  pendingInvites: TripInviteInfo[]
  currentUserRole: TripMemberRole
}
