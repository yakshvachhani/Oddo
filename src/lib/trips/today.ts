// ============================================================
// "Today" during a trip: which day it is where the traveller is, and what's next.
// Times in this app are wall-clock times at the destination, so "now" is too.
// ============================================================

import type { ItineraryDay, TripBooking } from '@/types'
import { tripDurationDays } from '@/lib/utils/date'

export interface LocalNow {
  date: string // "YYYY-MM-DD"
  time: string // "HH:MM"
}

/** The date and time in a timezone; the device's own when it is missing or unknown. */
export function localNow(now: Date, timeZone?: string | null): LocalNow {
  const read = (zone?: string) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(now)
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
    return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` }
  }
  try {
    return read(timeZone ?? undefined)
  } catch {
    return read()
  }
}

/** Each day's timezone: its city's, or else the nearest earlier (then later) city's. */
function dayTimezones(days: ItineraryDay[]): (string | null)[] {
  let last = days.find((d) => d.city?.timezone)?.city?.timezone ?? null
  return days.map((d) => (last = d.city?.timezone ?? last))
}

export type TodayInfo =
  | { phase: 'before'; daysUntil: number }
  | { phase: 'after' }
  | { phase: 'during'; now: LocalNow; day: ItineraryDay | null; timezone: string | null }

export function getToday(
  trip: { startDate: string; endDate: string },
  itinerary: ItineraryDay[],
  now: Date
): TodayInfo {
  const days = [...itinerary].sort((a, b) => a.dayNumber - b.dayNumber)
  const zones = dayTimezones(days)

  // The day whose date is today in its own city. Latest wins if a flight makes two match.
  for (let i = days.length - 1; i >= 0; i--) {
    const here = localNow(now, zones[i])
    if (here.date === days[i].date) return { phase: 'during', now: here, day: days[i], timezone: zones[i] }
  }

  const first = localNow(now, zones[0])
  if (first.date < trip.startDate) {
    return { phase: 'before', daysUntil: tripDurationDays(first.date, trip.startDate) - 1 }
  }
  const timezone = zones[zones.length - 1] ?? null
  const last = localNow(now, timezone)
  if (last.date > trip.endDate) return { phase: 'after' }
  return { phase: 'during', now: last, day: null, timezone }
}

/** The first booking that hasn't started yet. A booking saved without a time counts all day. */
export function nextBooking<T extends Pick<TripBooking, 'startDateTime'>>(bookings: T[], now: LocalNow): T | null {
  const current = `${now.date}T${now.time}`
  return (
    bookings
      .filter(({ startDateTime: s }) => s.slice(0, 16) >= (s.includes('T') ? current : now.date))
      .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime))[0] ?? null
  )
}

/**
 * A plain link that opens the phone's map app: Apple Maps on iPhone and iPad,
 * Google Maps elsewhere (the app if installed, otherwise the website). No key needed.
 */
export function directionsUrl(destination: string, isApple: boolean): string {
  const to = encodeURIComponent(destination)
  return isApple ? `https://maps.apple.com/?daddr=${to}` : `https://www.google.com/maps/dir/?api=1&destination=${to}`
}

export function isAppleMobile(nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): boolean {
  // iPads say "Macintosh", but no Mac has a touch screen
  return /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1)
}
