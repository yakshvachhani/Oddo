import type { NudgeScope } from '@/lib/realtime/useTripChannel'

/** Which cached API responses to refresh for each kind of change. */
export function keysForScope(tripId: string, scope: NudgeScope): (key: unknown) => boolean {
  const root = `/api/trips/${tripId}`
  const under = (...parts: string[]) => (k: string) => parts.some((p) => k === `${root}/${p}` || k.startsWith(`${root}/${p}/`) || k.startsWith(`${root}/${p}?`))
  return (key) => {
    if (typeof key !== 'string') return false
    if (scope === 'all') return key === root || key.startsWith(`${root}/`)
    switch (scope) {
      case 'trip': return key === root || key.startsWith(`${root}/itinerary`) || key.startsWith(`${root}/print`)
      case 'itinerary': return under('itinerary', 'budget')(key) || key === root
      case 'budget': return under('budget', 'expenses')(key)
      case 'bookings': return under('bookings')(key)
      case 'members': return key === root || under('members', 'expenses')(key)
      case 'packing': return under('packing')(key)
      case 'journal': return under('journal')(key)
    }
  }
}

