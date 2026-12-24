// ============================================================
// Invite lifecycle: owner creates a copyable link → invitee accepts it while
// logged in with the matching, verified email.
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase, seedTrip, type TripFixture } from './fixtures'
import { hashInviteToken } from '@/lib/trips/invites'

const members = () => import('@/app/api/trips/[tripId]/members/route')
const member = () => import('@/app/api/trips/[tripId]/members/[memberId]/route')
const regen = () => import('@/app/api/trips/[tripId]/members/[memberId]/invite/route')
const preview = () => import('@/app/api/invites/[token]/route')
const accept = () => import('@/app/api/invites/[token]/accept/route')
const decline = () => import('@/app/api/invites/[token]/decline/route')
const tripRoute = () => import('@/app/api/trips/[tripId]/route')

let t: TripFixture
const INVITEE = 'sam@example.test'
let sam: { id: string; email: string }
let other: { id: string; email: string }

const tokenFrom = (path: string) => path.replace('/invite/', '')

async function invite(email = INVITEE, role: 'EDITOR' | 'VIEWER' = 'EDITOR') {
  setSession(t.session)
  const { POST } = await members()
  const res = await call(POST, { method: 'POST', params: { tripId: t.tripId }, body: { email, role } })
  expect(res.status, JSON.stringify(res.json)).toBe(201)
  return { token: tokenFrom(res.json.data.invite.path), memberId: res.json.data.invite.memberId as string, res }
}

beforeEach(async () => {
  await resetDatabase()
  t = await seedTrip('alice')
  const u1 = await prisma.user.create({ data: { email: INVITEE, fullName: 'Sam' } })
  const u2 = await prisma.user.create({ data: { email: 'eve@example.test', fullName: 'Eve' } })
  sam = { id: u1.id, email: INVITEE }
  other = { id: u2.id, email: 'eve@example.test' }
  setSession(null)
})

describe('creating an invite', () => {
  it('returns a one-time copyable link and stores only its hash; grants nothing yet', async () => {
    const { token, memberId } = await invite()
    const row = await prisma.tripMember.findUniqueOrThrow({ where: { id: memberId } })
    expect(row).toMatchObject({ status: 'PENDING', userId: null, role: 'EDITOR', invitedById: t.userId })
    expect(row.inviteTokenHash).toBe(hashInviteToken(token))
    expect(row.inviteTokenHash).not.toContain(token)
    const days = (row.inviteExpiresAt!.getTime() - Date.now()) / 86_400_000
    expect(days).toBeGreaterThan(13.9)
    expect(days).toBeLessThanOrEqual(14)

    setSession(sam) // Sam has an account but hasn't accepted
    const { GET } = await tripRoute()
    expect((await call(GET, { method: 'GET', params: { tripId: t.tripId } })).status).toBe(404)
  })

  it('refuses to invite the owner or someone already on the trip', async () => {
    setSession(t.session)
    const { POST } = await members()
    expect((await call(POST, { method: 'POST', params: { tripId: t.tripId }, body: { email: t.session.email } })).status).toBe(409)
    const { token } = await invite()
    setSession(sam)
    await call((await accept()).POST, { method: 'POST', params: { token } })
    setSession(t.session)
    expect((await call(POST, { method: 'POST', params: { tripId: t.tripId }, body: { email: INVITEE } })).status).toBe(409)
  })

  it('re-inviting a pending address replaces the old link', async () => {
    const first = await invite()
    const second = await invite()
    expect(second.memberId).toBe(first.memberId)
    setSession(sam)
    expect((await call((await accept()).POST, { method: 'POST', params: { token: first.token } })).status).toBe(404)
    expect((await call((await accept()).POST, { method: 'POST', params: { token: second.token } })).status).toBe(200)
  })

  it('the owner can issue a fresh link for a legacy list-only member', async () => {
    setSession(t.session)
    const { POST } = await regen()
    const res = await call(POST, { method: 'POST', params: { tripId: t.tripId, memberId: t.memberId } })
    expect(res.status).toBe(200)
    expect(res.json.data.invite.path).toMatch(/^\/invite\/[\w-]{40,}$/)
  })
})

describe('accepting', () => {
  it('works for the matching verified account and grants exactly the invited role', async () => {
    const { token } = await invite(INVITEE, 'VIEWER')
    setSession(sam)
    const res = await call((await accept()).POST, { method: 'POST', params: { token } })
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    expect(res.json.data).toMatchObject({ tripId: t.tripId, role: 'VIEWER' })

    const row = await prisma.tripMember.findFirstOrThrow({ where: { tripId: t.tripId, email: INVITEE } })
    expect(row).toMatchObject({ status: 'ACCEPTED', userId: sam.id, inviteTokenHash: null })

    const { GET } = await tripRoute()
    const got = await call(GET, { method: 'GET', params: { tripId: t.tripId } })
    expect(got.json.data.myRole).toBe('VIEWER')
    const { PATCH } = await tripRoute()
    expect((await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body: { title: 'x' } })).status).toBe(403)
  })

  it('matches the email case-insensitively', async () => {
    const { token } = await invite('Sam@Example.TEST')
    setSession({ ...sam, email: 'SAM@example.test' })
    expect((await call((await accept()).POST, { method: 'POST', params: { token } })).status).toBe(200)
  })

  it('rejects a logged-in account with a different email', async () => {
    const { token, memberId } = await invite()
    setSession(other)
    const res = await call((await accept()).POST, { method: 'POST', params: { token } })
    expect(res.status).toBe(403)
    expect(res.json.error).toMatch(/different email/)
    expect(res.json.error).not.toContain(INVITEE) // the invited address isn't leaked
    expect(await prisma.tripMember.findUniqueOrThrow({ where: { id: memberId } })).toMatchObject({ status: 'PENDING', userId: null })
  })

  it('rejects the right email when the account is not verified', async () => {
    const { token, memberId } = await invite()
    setSession({ ...sam, emailVerified: false })
    const res = await call((await accept()).POST, { method: 'POST', params: { token } })
    expect(res.status).toBe(403)
    expect(res.json.error).toMatch(/verify/i)
    expect((await prisma.tripMember.findUniqueOrThrow({ where: { id: memberId } })).status).toBe('PENDING')
  })

  it('requires login', async () => {
    const { token } = await invite()
    setSession(null)
    expect((await call((await accept()).POST, { method: 'POST', params: { token } })).status).toBe(401)
  })

  it('rejects unknown tokens, reused tokens and expired invites', async () => {
    const { token, memberId } = await invite()
    setSession(sam)
    const { POST } = await accept()
    expect((await call(POST, { method: 'POST', params: { token: 'nope' } })).status).toBe(404)

    await prisma.tripMember.update({ where: { id: memberId }, data: { inviteExpiresAt: new Date(Date.now() - 1000) } })
    const expired = await call(POST, { method: 'POST', params: { token } })
    expect(expired.status).toBe(410)
    expect((await prisma.tripMember.findUniqueOrThrow({ where: { id: memberId } })).status).toBe('PENDING')

    await prisma.tripMember.update({ where: { id: memberId }, data: { inviteExpiresAt: new Date(Date.now() + 60_000) } })
    expect((await call(POST, { method: 'POST', params: { token } })).status).toBe(200)
    expect((await call(POST, { method: 'POST', params: { token } })).status).toBe(404) // single use
  })

  it('only one of two simultaneous accepts wins', async () => {
    const { token } = await invite()
    setSession(sam)
    const { POST } = await accept()
    const [r1, r2] = await Promise.all([
      call(POST, { method: 'POST', params: { token } }),
      call(POST, { method: 'POST', params: { token } }),
    ])
    expect([r1.status, r2.status].filter((s) => s === 200)).toHaveLength(1)
    expect(await prisma.tripMember.count({ where: { tripId: t.tripId, email: INVITEE, status: 'ACCEPTED' } })).toBe(1)
  })

  it('the owner cannot accept an invite to their own trip', async () => {
    const { token } = await invite(t.session.email.replace('alice', 'alice2'))
    await prisma.tripMember.updateMany({ where: { inviteTokenHash: hashInviteToken(token) }, data: { email: t.session.email } })
    setSession(t.session)
    expect((await call((await accept()).POST, { method: 'POST', params: { token } })).status).toBe(409)
  })

  it('a revoked (removed) invite no longer works, and re-inviting a removed person starts fresh', async () => {
    const { token, memberId } = await invite()
    setSession(t.session)
    expect((await call((await member()).DELETE, { method: 'DELETE', params: { tripId: t.tripId, memberId } })).status).toBe(200)
    setSession(sam)
    expect((await call((await accept()).POST, { method: 'POST', params: { token } })).status).toBe(404)

    const again = await invite()
    expect(again.memberId).toBe(memberId)
    setSession(sam)
    expect((await call((await accept()).POST, { method: 'POST', params: { token: again.token } })).status).toBe(200)
  })

  it('a removed member\'s old access does not come back without a new accepted invite', async () => {
    const { token, memberId } = await invite()
    setSession(sam)
    await call((await accept()).POST, { method: 'POST', params: { token } })
    setSession(t.session)
    await call((await member()).DELETE, { method: 'DELETE', params: { tripId: t.tripId, memberId } })
    setSession(sam)
    expect((await call((await tripRoute()).GET, { method: 'GET', params: { tripId: t.tripId } })).status).toBe(404)
  })

  it('role changes by the owner apply immediately', async () => {
    const { token, memberId } = await invite(INVITEE, 'EDITOR')
    setSession(sam)
    await call((await accept()).POST, { method: 'POST', params: { token } })
    const { PATCH } = await tripRoute()
    const patch = () => call(PATCH, { method: 'PATCH', params: { tripId: t.tripId }, body: { title: 'By Sam' } })
    expect((await patch()).status).toBe(200)
    setSession(t.session)
    await call((await member()).PATCH, { method: 'PATCH', params: { tripId: t.tripId, memberId }, body: { role: 'VIEWER' } })
    setSession(sam)
    expect((await patch()).status).toBe(403)
  })
})

describe('previewing and declining', () => {
  it('preview shows the trip and whether this account may accept, without revealing the invited email', async () => {
    const { token } = await invite()
    const { GET } = await preview()
    setSession(sam)
    const ok = await call(GET, { method: 'GET', params: { token } })
    expect(ok.json.data).toMatchObject({ tripTitle: 'Trip alice', role: 'EDITOR', emailMatches: true, emailVerified: true })
    setSession(other)
    const wrong = await call(GET, { method: 'GET', params: { token } })
    expect(wrong.json.data.emailMatches).toBe(false)
    expect(JSON.stringify(wrong.json)).not.toContain(INVITEE)
    setSession(null)
    expect((await call(GET, { method: 'GET', params: { token } })).status).toBe(401)
  })

  it('declining requires the matching account and ends the invite', async () => {
    const { token, memberId } = await invite()
    const { POST } = await decline()
    setSession(other)
    expect((await call(POST, { method: 'POST', params: { token } })).status).toBe(403)
    setSession(sam)
    expect((await call(POST, { method: 'POST', params: { token } })).status).toBe(200)
    expect((await prisma.tripMember.findUniqueOrThrow({ where: { id: memberId } })).status).toBe('REMOVED')
    expect((await call((await accept()).POST, { method: 'POST', params: { token } })).status).toBe(404)
  })
})
