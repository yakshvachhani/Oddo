// The status a trip is shown with, worked out each time it is read (no scheduled job).
//
//  - DRAFT, CANCELLED and COMPLETED are only ever stored because someone chose
//    them, so they are kept.
//  - PLANNED and ONGOING follow the dates.
//
// "Today" is the destination's date: the first city with a time zone decides when
// the trip starts, the last one when it ends. With no city, UTC is used.

import type { Prisma } from '@prisma/client'
import type { TripStatus } from '@/types'

const FOLLOWS_DATES: TripStatus[] = ['PLANNED', 'ONGOING']

/** Add to a trip query as `itineraryDays: ZONE_DAYS` so the destination's time zone is known. */
export const ZONE_DAYS = {
  where: { city: { is: { timezone: { not: null } } } },
  orderBy: { dayNumber: 'asc' },
  select: { city: { select: { timezone: true } } },
} satisfies Prisma.Trip$itineraryDaysArgs

interface StatusSource {
  status: string
  startDate: Date
  endDate: Date
  /** Ordered by day number */
  itineraryDays?: Array<{ city: { timezone: string | null } | null }>
}

/** YYYY-MM-DD at `now` in the time zone; UTC when the zone is missing or unknown. */
function dateIn(timeZone: string | undefined, now: Date): string {
  if (timeZone) {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
    } catch {
      // not a time zone this server knows
    }
  }
  return now.toISOString().slice(0, 10)
}

export function effectiveStatus(trip: StatusSource, now: Date = new Date()): TripStatus {
  const stored = trip.status as TripStatus
  if (!FOLLOWS_DATES.includes(stored)) return stored
  const zones = (trip.itineraryDays ?? []).flatMap((d) => d.city?.timezone || [])
  if (dateIn(zones[zones.length - 1], now) > trip.endDate.toISOString().slice(0, 10)) return 'COMPLETED'
  if (dateIn(zones[0], now) >= trip.startDate.toISOString().slice(0, 10)) return 'ONGOING'
  return 'PLANNED'
}

/** Which stored values can be shown as `status`: narrows the query before filtering. */
export function storedStatusesFor(status: string): string[] {
  if (FOLLOWS_DATES.includes(status as TripStatus)) return FOLLOWS_DATES
  return status === 'COMPLETED' ? ['COMPLETED', ...FOLLOWS_DATES] : [status]
}
