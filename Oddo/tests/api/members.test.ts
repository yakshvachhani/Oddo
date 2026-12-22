import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const mockCollab = vi.hoisted(() => ({
  currentUserId: 'owner-1',
  users: new Map<string, any>(),
  trips: new Map<string, any>(),
  members: new Map<string, any>(),
  invites: new Map<string, any>(),
  seq: 1,
}))

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: { id: mockCollab.currentUserId } },
        error: null,
      })),
    },
  })),
  createSupabaseAdminClient: vi.fn(),
}))

vi.mock('@/lib/prisma', () => {
  const tx = {
    tripMember: {
      upsert: vi.fn(async ({ where, create, update }: any) => {
        const existing = Array.from(mockCollab.members.values()).find(
          (m) =>
            m.tripId === where.tripId_userId.tripId &&
            m.userId === where.tripId_userId.userId
        )
        if (existing) {
          existing.role = update.role
          return existing
        }
        const member = {
          id: `member-${mockCollab.seq++}`,
          ...create,
          joinedAt: new Date('2026-12-01T00:00:00Z'),
        }
        mockCollab.members.set(member.id, member)
        return member
      }),
    },
    tripInvite: {
      update: vi.fn(async ({ where, data }: any) => {
        const inv = Array.from(mockCollab.invites.values()).find((i) => i.id === where.id)
        if (inv) Object.assign(inv, data)
        return inv
      }),
    },
  }

  return {
    prisma: {
      $transaction: vi.fn(async (cb: any) => cb(tx)),
      user: {
        findUnique: vi.fn(async ({ where }: any) => mockCollab.users.get(where.id) ?? null),
      },
      trip: {
        findUnique: vi.fn(async ({ where }: any) => {
          const t = mockCollab.trips.get(where.id)
          if (!t) return null
          return {
            ...t,
            user: mockCollab.users.get(t.userId),
            members: Array.from(mockCollab.members.values())
              .filter((m) =>
                m.tripId === t.id &&
                (!where.members || m.userId === where.members.where.userId)
              )
              .map((m) => ({ ...m, user: mockCollab.users.get(m.userId) })),
          }
        }),
      },
      tripMember: {
        findFirst: vi.fn(async ({ where }: any) =>
          Array.from(mockCollab.members.values()).find((m) => {
            if (where.tripId && m.tripId !== where.tripId) return false
            if (where.user?.email?.equals) {
              const u = mockCollab.users.get(m.userId)
              return u?.email.toLowerCase() === where.user.email.equals.toLowerCase()
            }
            return true
          }) ?? null
        ),
      },
      tripInvite: {
        updateMany: vi.fn(async () => ({ count: 0 })),
        create: vi.fn(async ({ data }: any) => {
          const inv = {
            id: `invite-${mockCollab.seq++}`,
            ...data,
            createdAt: new Date('2026-12-01T00:00:00Z'),
            acceptedAt: null,
            invitedBy: mockCollab.users.get(data.invitedById),
          }
          mockCollab.invites.set(inv.token, inv)
          return inv
        }),
        findUnique: vi.fn(async ({ where }: any) => {
          const inv = mockCollab.invites.get(where.token)
          if (!inv) return null
          return { ...inv, trip: mockCollab.trips.get(inv.tripId) }
        }),
      },
    },
  }
})

import { POST as inviteMember } from '@/app/api/trips/[tripId]/members/route'
import { POST as acceptInvite } from '@/app/api/invites/[token]/accept/route'

describe('collaborative trip members invite/accept flow', () => {
  beforeEach(() => {
    mockCollab.users.clear()
    mockCollab.trips.clear()
    mockCollab.members.clear()
    mockCollab.invites.clear()
    mockCollab.seq = 1
    mockCollab.currentUserId = 'owner-1'

    mockCollab.users.set('owner-1', {
      id: 'owner-1',
      email: 'owner@example.com',
      fullName: 'Owner',
      avatarUrl: null,
      bio: null,
      preferredCurrency: 'USD',
      isAdmin: false,
      createdAt: new Date('2026-12-01T00:00:00Z'),
    })
    mockCollab.users.set('friend-2', {
      id: 'friend-2',
      email: 'friend@example.com',
      fullName: 'Friend',
      avatarUrl: null,
      bio: null,
      preferredCurrency: 'USD',
      isAdmin: false,
      createdAt: new Date('2026-12-01T00:00:00Z'),
    })
    mockCollab.trips.set('trip-1', {
      id: 'trip-1',
      userId: 'owner-1',
      title: 'Shared Kyoto Trip',
    })
  })

  it('allows owner to invite, blocks wrong email from accepting, and lets invited user join', async () => {
    // Owner invites friend@example.com as EDITOR
    const inviteRes = await inviteMember(
      new NextRequest('http://localhost:3000/api/trips/trip-1/members', {
        method: 'POST',
        body: JSON.stringify({ email: 'friend@example.com', role: 'EDITOR' }),
        headers: { 'Content-Type': 'application/json' },
      }),
      { params: { tripId: 'trip-1' } }
    )
    expect(inviteRes.status).toBe(201)
    const { data: invite } = await inviteRes.json()
    expect(invite.token).toBeTruthy()
    expect(invite.role).toBe('EDITOR')

    // Another account cannot accept an invite meant for friend@example.com
    const wrongRes = await acceptInvite(
      new NextRequest(`http://localhost:3000/api/invites/${invite.token}/accept`, {
        method: 'POST',
      }),
      { params: { token: invite.token } }
    )
    expect(wrongRes.status).toBe(403)

    // Invited friend accepts successfully
    mockCollab.currentUserId = 'friend-2'
    const acceptRes = await acceptInvite(
      new NextRequest(`http://localhost:3000/api/invites/${invite.token}/accept`, {
        method: 'POST',
      }),
      { params: { token: invite.token } }
    )
    expect(acceptRes.status).toBe(200)
    const { data: joined } = await acceptRes.json()
    expect(joined).toEqual({ tripId: 'trip-1', role: 'EDITOR' })
    expect(mockCollab.members.size).toBe(1)
  })
})
