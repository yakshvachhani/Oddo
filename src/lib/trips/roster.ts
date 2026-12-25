// ============================================================
// Trip roster — the owner plus TripMember rows.
// Used by the members API and group expense splitting.
// Removed members stay in the data (so past expenses keep their name) but
// are only returned when asked for with { includeFormer: true }.
// ============================================================

import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/auth/helpers'
import type { TripRosterMember, TripRosterRole } from '@/types'

export async function getTripRoster(
  tripId: string,
  opts: { includeFormer?: boolean } = {}
): Promise<TripRosterMember[]> {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: {
      userId: true,
      user: { select: { email: true, fullName: true } },
      members: {
        where: opts.includeFormer ? {} : { status: { not: 'REMOVED' } },
        orderBy: { createdAt: 'asc' },
      },
    },
  })
  if (!trip) throw new ApiError(404, 'Trip not found.')

  const ownerEmail = trip.user.email.toLowerCase()
  const owner: TripRosterMember = {
    id: 'owner',
    email: ownerEmail,
    name: trip.user.fullName || ownerEmail.split('@')[0],
    role: 'OWNER',
    status: 'ACCEPTED',
    userId: trip.userId,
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
        status: (m.status === 'ACCEPTED' ? 'ACCEPTED' : m.status === 'REMOVED' ? 'REMOVED' : 'PENDING') as
          TripRosterMember['status'],
        userId: m.status === 'ACCEPTED' ? m.userId : null,
      })),
  ]
}
