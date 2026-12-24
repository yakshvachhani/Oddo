// ============================================================
// Trip roster — the owner plus invited TripMember rows.
// Used by the members API and group expense splitting.
// ============================================================

import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/auth/helpers'
import type { TripRosterMember, TripRosterRole } from '@/types'

export async function getTripRoster(tripId: string): Promise<TripRosterMember[]> {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: {
      user: { select: { email: true, fullName: true } },
      members: { orderBy: { createdAt: 'asc' } },
    },
  })
  if (!trip) throw new ApiError(404, 'Trip not found.')

  const ownerEmail = trip.user.email.toLowerCase()
  const owner: TripRosterMember = {
    id: 'owner',
    email: ownerEmail,
    name: trip.user.fullName || ownerEmail.split('@')[0],
    role: 'OWNER',
  }

  return [
    owner,
    ...trip.members
      .filter((m) => m.email.toLowerCase() !== ownerEmail)
      .map((m) => ({
        id: m.id,
        email: m.email.toLowerCase(),
        name: m.name || m.email.split('@')[0],
        role: (m.role === 'EDITOR' ? 'EDITOR' : 'VIEWER') as TripRosterRole,
      })),
  ]
}
