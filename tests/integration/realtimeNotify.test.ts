// ============================================================
// Server → "something changed" nudges: content-free, only after successful
// writes, never able to fail a write, coalesced.
// ============================================================

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase, seedTrip, seedPersonas, type TripFixture, type Persona, type TestSessionData } from './fixtures'
import { setRealtimeSender, scopeForPath, NOTIFY_COOLDOWN_MS } from '@/lib/realtime/notify'

let t: TripFixture
let who: Record<Persona, TestSessionData>
let sent: Array<{ tripId: string; message: Record<string, unknown> }>

beforeEach(async () => {
  await resetDatabase()
  t = await seedTrip('alice')
  who = await seedPersonas(t)
  sent = []
  setRealtimeSender(async (tripId, message) => void sent.push({ tripId, message }))
  setSession(null)
})
afterEach(async () => {
  setRealtimeSender(null)
  await new Promise((r) => setTimeout(r, NOTIFY_COOLDOWN_MS + 100)) // let cooldown timers finish between tests
})

const itemPatch = async (p: Persona, body: object = { title: 'x' }) => {
  const { PATCH } = await import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/items/[itemId]/route')
  setSession(who[p])
  return call(PATCH, { method: 'PATCH', path: `/api/trips/${t.tripId}/itinerary/days/${t.day1Id}/items/${t.itemId}`, params: { tripId: t.tripId, dayId: t.day1Id, itemId: t.itemId }, body })
}

describe('what is sent', () => {
  it('a successful edit sends exactly { v: 1, scope } for that trip, and nothing about the content', async () => {
    const res = await itemPatch('editor', { title: 'Secret plan title', description: 'secret@example.test' })
    expect(res.status).toBe(200)
    expect(sent).toHaveLength(1)
    expect(sent[0].tripId).toBe(t.tripId)
    expect(sent[0].message).toEqual({ v: 1, scope: 'itinerary' })
    const wire = JSON.stringify(sent)
    for (const leak of ['Secret plan title', 'secret@example.test', who.editor.id, who.editor.email, 'alice@example.test']) expect(wire).not.toContain(leak)
  })

  it.each([
    ['PATCH', '/api/trips/T', 'trip'],
    ['POST', '/api/trips/T/itinerary/apply-plan', 'itinerary'],
    ['PATCH', '/api/trips/T/budget/I', 'budget'],
    ['POST', '/api/trips/T/expenses', 'budget'],
    ['DELETE', '/api/trips/T/bookings/B', 'bookings'],
    ['POST', '/api/trips/T/members', 'members'],
    ['POST', '/api/trips/T/share', 'members'],
    ['PATCH', '/api/trips/T/packing/P', 'packing'],
    ['POST', '/api/trips/T/journal', 'journal'],
  ])('%s %s → %s', (method, path, scope) => {
    expect(scopeForPath(path, method)).toBe(scope)
  })

  it.each([
    ['GET', '/api/trips/T/itinerary'],
    ['POST', '/api/trips/T/notes'], // private to their author
    ['DELETE', '/api/trips/T/documents/D'],
    ['POST', '/api/trips/T/bookings/parse'], // reads pasted text, saves nothing
    ['POST', '/api/photos/upload'],
    ['POST', '/api/ai/assistant'],
  ])('%s %s tells nobody', (method, path) => {
    expect(scopeForPath(path, method)).toBeNull()
  })
})

describe('only successful writes by people who may write', () => {
  it('failed or refused requests send nothing', async () => {
    expect((await itemPatch('viewer')).status).toBe(403)
    for (const p of ['pending', 'removed', 'outsider'] as const) expect((await itemPatch(p)).status).toBe(404)
    expect((await itemPatch('editor', { title: '' })).status).toBe(400)
    expect((await itemPatch('editor', { title: 'x', ifUpdatedAt: '2000-01-01T00:00:00.000Z' })).status).toBe(409)
    expect(sent).toEqual([])
  })

  it('reads send nothing', async () => {
    const { GET } = await import('@/app/api/trips/[tripId]/itinerary/route')
    setSession(who.viewer)
    expect((await call(GET, { method: 'GET', path: `/api/trips/${t.tripId}/itinerary`, params: { tripId: t.tripId } })).status).toBe(200)
    expect(sent).toEqual([])
  })

  it('private notes send nothing', async () => {
    const { POST } = await import('@/app/api/trips/[tripId]/notes/route')
    setSession(who.owner)
    expect((await call(POST, { method: 'POST', path: `/api/trips/${t.tripId}/notes`, params: { tripId: t.tripId }, body: { title: 'a', content: 'b' } })).status).toBe(201)
    expect(sent).toEqual([])
  })

  it('removing a member tells the trip (so their open page re-checks access)', async () => {
    const { DELETE } = await import('@/app/api/trips/[tripId]/members/[memberId]/route')
    const member = await prisma.tripMember.findFirstOrThrow({ where: { userId: who.editor.id } })
    setSession(who.owner)
    const res = await call(DELETE, { method: 'DELETE', path: `/api/trips/${t.tripId}/members/${member.id}`, params: { tripId: t.tripId, memberId: member.id } })
    expect(res.status).toBe(200)
    expect(sent.map((s) => s.message)).toEqual([{ v: 1, scope: 'members' }])
  })

  it('accepting an invite tells the trip', async () => {
    const { newInvite } = await import('@/lib/trips/invites')
    const inv = newInvite()
    const invitee = await prisma.user.create({ data: { email: 'invitee@example.test' } })
    await prisma.tripMember.create({
      data: { tripId: t.tripId, email: 'invitee@example.test', role: 'VIEWER', status: 'PENDING', inviteTokenHash: inv.hash, inviteExpiresAt: inv.expiresAt },
    })
    const { POST } = await import('@/app/api/invites/[token]/accept/route')
    setSession({ id: invitee.id, email: 'invitee@example.test', emailVerified: true })
    const token = inv.path.split('/').pop()!
    const res = await call(POST, { method: 'POST', path: `/api/invites/${token}/accept`, params: { token } })
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    expect(sent.map((s) => s.message)).toEqual([{ v: 1, scope: 'members' }])
  })
})

describe('never in the way', () => {
  it('a sender that throws or rejects does not fail the write', async () => {
    setRealtimeSender(async () => { throw new Error('Realtime is down') })
    expect((await itemPatch('editor')).status).toBe(200)
    setRealtimeSender(() => { throw new Error('sync boom') })
    await new Promise((r) => setTimeout(r, NOTIFY_COOLDOWN_MS + 100))
    expect((await itemPatch('editor')).status).toBe(200)
  })

  it('a burst is coalesced: one now, one more after the cooldown (not one per write)', async () => {
    for (let i = 0; i < 5; i++) expect((await itemPatch('editor', { title: `t${i}` })).status).toBe(200)
    expect(sent).toHaveLength(1)
    await new Promise((r) => setTimeout(r, NOTIFY_COOLDOWN_MS + 200))
    expect(sent).toHaveLength(2)
  })

  it('different trips and scopes are not coalesced together', async () => {
    const { notifyTripChanged } = await import('@/lib/realtime/notify')
    notifyTripChanged('trip-a', 'itinerary')
    notifyTripChanged('trip-b', 'itinerary')
    notifyTripChanged('trip-a', 'budget')
    expect(sent.map((s) => `${s.tripId}:${s.message.scope}`)).toEqual(['trip-a:itinerary', 'trip-b:itinerary', 'trip-a:budget'])
  })

  it('without the Supabase URL/key configured the default sender does nothing and does not throw', async () => {
    setRealtimeSender(null)
    const keep = { u: process.env.NEXT_PUBLIC_SUPABASE_URL, k: process.env.SUPABASE_SERVICE_ROLE_KEY }
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    try {
      expect((await itemPatch('editor')).status).toBe(200)
    } finally {
      if (keep.u) process.env.NEXT_PUBLIC_SUPABASE_URL = keep.u
      if (keep.k) process.env.SUPABASE_SERVICE_ROLE_KEY = keep.k
    }
  })
})

describe('roster exposes account ids only for accepted people', () => {
  it('owner and accepted members have a userId; pending have none; removed are not listed', async () => {
    const { GET } = await import('@/app/api/trips/[tripId]/members/route')
    setSession(who.owner)
    const res = await call(GET, { method: 'GET', path: `/api/trips/${t.tripId}/members`, params: { tripId: t.tripId } })
    const byEmail = Object.fromEntries(res.json.data.members.map((m: { email: string }) => [m.email, m]))
    expect(byEmail[who.owner.email].userId).toBe(who.owner.id)
    expect(byEmail[who.editor.email].userId).toBe(who.editor.id)
    expect(byEmail[who.viewer.email].userId).toBe(who.viewer.id)
    expect(byEmail[who.pending.email].userId).toBeNull()
    expect(byEmail[who.removed.email]).toBeUndefined()
  })
})
