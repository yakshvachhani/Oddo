// ============================================================
// Presence = "who has this trip open". The wire carries only an account id
// (and optionally the id of the item being edited): no names, no emails.
// Names come from our own members API, and an id that isn't a CURRENT
// accepted member of the trip is ignored, so a removed member or an
// outsider's spoofed entry never shows up.
// ============================================================

import type { TripRosterMember } from '@/types'

/** What a browser announces. Keep it this small. */
export interface PresencePayload {
  userId: string
  /** id of the itinerary item the person is editing right now */
  editing?: string | null
}

export interface PresentPerson {
  userId: string
  name: string
  editing: string | null
  isMe: boolean
}

/** Accepts anything the channel hands back and keeps only well-formed payloads. */
export function readPresencePayloads(state: Record<string, unknown[]>): PresencePayload[] {
  const out: PresencePayload[] = []
  for (const entries of Object.values(state)) {
    for (const e of entries as Array<Record<string, unknown>>) {
      if (e && typeof e.userId === 'string' && e.userId.length <= 64) {
        out.push({ userId: e.userId, editing: typeof e.editing === 'string' ? e.editing.slice(0, 64) : null })
      }
    }
  }
  return out
}

export function resolvePresence(payloads: PresencePayload[], roster: TripRosterMember[], myUserId: string | null): PresentPerson[] {
  const current = new Map<string, TripRosterMember>()
  for (const m of roster) if (m.status === 'ACCEPTED' && m.userId) current.set(m.userId, m)

  const seen = new Map<string, PresentPerson>()
  for (const p of payloads) {
    const member = current.get(p.userId)
    if (!member) continue // not a current member: ignore
    const prev = seen.get(p.userId)
    // the same person in two tabs counts once; "editing" wins if either tab is editing
    seen.set(p.userId, {
      userId: p.userId,
      name: member.name,
      editing: prev?.editing ?? p.editing ?? null,
      isMe: p.userId === myUserId,
    })
  }
  return Array.from(seen.values()).sort((a, b) => Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name))
}
