// ============================================================
// Server → browsers: "something changed" on a trip. Nothing else.
//   - The message is { v: 1, scope }. No trip data, no ids, no names, no emails.
//     Clients react by re-fetching through our own role-checked API.
//   - Sent with the service-role key (server only) to the PRIVATE channel
//     'trip:<tripId>'. Browsers cannot broadcast (no insert policy), so this
//     is the only source of these messages.
//   - Best effort: a send never throws, never delays or fails the write, and
//     is silently skipped when Realtime isn't configured or is down.
//   - Bursts are coalesced to at most one message per trip and scope per second
//     (the free plan allows 100 messages/second in total).
// ============================================================

export type TripScope = 'trip' | 'itinerary' | 'budget' | 'bookings' | 'members' | 'packing' | 'journal'

export const NOTIFY_COOLDOWN_MS = 1000
const SEND_TIMEOUT_MS = 1500

export type RealtimeSender = (tripId: string, message: { v: 1; scope: TripScope }) => Promise<void>

/** Which scope a successful write belongs to, from the request path; null = nobody else needs to know. */
export function scopeForPath(pathname: string, method: string): TripScope | null {
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return null
  const m = /^\/api\/trips\/[^/]+(?:\/([^/]+))?/.exec(pathname)
  if (!m) return null
  if (pathname.endsWith('/bookings/parse')) return null // reads pasted text, saves nothing
  switch (m[1]) {
    case undefined: return 'trip'
    case 'itinerary': return 'itinerary'
    case 'budget':
    case 'expenses': return 'budget'
    case 'bookings': return 'bookings'
    case 'members':
    case 'share': return 'members'
    case 'packing': return 'packing'
    case 'journal': return 'journal'
    default: return null // notes and documents are private to their author
  }
}

const defaultSender: RealtimeSender = async (tripId, message) => {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !key) return
  const topic = encodeURIComponent(`trip:${tripId}`)
  await fetch(`${base.replace(/\/$/, '')}/realtime/v1/api/broadcast/${topic}/events/changed?private=true`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  })
}

let sender: RealtimeSender = defaultSender
/** Tests only. */
export function setRealtimeSender(fn: RealtimeSender | null) {
  sender = fn ?? defaultSender
}

const cooling = new Map<string, { pending: boolean }>()

function send(tripId: string, scope: TripScope) {
  sender(tripId, { v: 1, scope }).catch(() => {})
}

export function notifyTripChanged(tripId: string, scope: TripScope): void {
  try {
    const key = `${tripId}:${scope}`
    const state = cooling.get(key)
    if (state) {
      state.pending = true // announced once when the cooldown ends
      return
    }
    const entry = { pending: false }
    cooling.set(key, entry)
    send(tripId, scope)
    const timer = setTimeout(() => {
      cooling.delete(key)
      if (entry.pending) notifyTripChanged(tripId, scope)
    }, NOTIFY_COOLDOWN_MS)
    ;(timer as { unref?: () => void }).unref?.()
  } catch {
    // never let a notification break a write
  }
}
