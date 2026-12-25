import { describe, it, expect } from 'vitest'
import { readPresencePayloads, resolvePresence } from './presence'
import type { TripRosterMember } from '@/types'

const m = (userId: string | null, name: string, status: TripRosterMember['status'] = 'ACCEPTED'): TripRosterMember => ({
  id: name, email: `${name.toLowerCase()}@example.test`, name, role: 'EDITOR', status, userId,
})
const roster = [m('u-owner', 'Olive'), m('u-ed', 'Ed'), m('u-pending', 'Pat', 'PENDING'), m('u-gone', 'Gone', 'REMOVED'), m(null, 'NoAccount')]

describe('presence', () => {
  it('shows names from the roster, never anything from the wire', () => {
    const people = resolvePresence([{ userId: 'u-ed', editing: null }], roster, 'u-owner')
    expect(people).toEqual([{ userId: 'u-ed', name: 'Ed', editing: null, isMe: false }])
    expect(JSON.stringify(people)).not.toContain('@')
  })

  it('ignores ids that are not current accepted members (removed, pending, outsiders, made-up)', () => {
    const people = resolvePresence(
      ['u-gone', 'u-pending', 'u-stranger', '../../x', 'u-owner'].map((userId) => ({ userId })),
      roster, null)
    expect(people.map((p) => p.name)).toEqual(['Olive'])
  })

  it('counts a person once across tabs, keeps "editing" if any tab has it, puts me first', () => {
    const people = resolvePresence(
      [{ userId: 'u-ed', editing: null }, { userId: 'u-ed', editing: 'item-1' }, { userId: 'u-owner' }],
      roster, 'u-owner')
    expect(people.map((p) => [p.name, p.isMe, p.editing])).toEqual([['Olive', true, null], ['Ed', false, 'item-1']])
  })

  it('reads only well-formed payloads from the channel state and drops extra fields', () => {
    const out = readPresencePayloads({
      k1: [{ userId: 'u-ed', editing: 'i1', email: 'leak@example.test', name: 'Spoofed' }, { nope: 1 }, null as never],
      k2: [{ userId: 42 }, { userId: 'x'.repeat(100) }, { userId: 'u-owner', editing: 7 }],
    })
    expect(out).toEqual([{ userId: 'u-ed', editing: 'i1' }, { userId: 'u-owner', editing: null }])
    expect(JSON.stringify(out)).not.toContain('leak@')
  })

  it('a roster without ids (pending/legacy) yields nobody', () => {
    expect(resolvePresence([{ userId: 'u-ed' }], [m(null, 'Ed')], null)).toEqual([])
  })
})
