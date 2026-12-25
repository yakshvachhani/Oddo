// ============================================================
// Admin dashboard: server-side admin checks on the API and the page, and no
// way for a user to promote themselves.
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase, seedTrip, seedPersonas, type TripFixture, type Persona, type TestSessionData } from './fixtures'

let t: TripFixture
let who: Record<Persona, TestSessionData>
let admin: TestSessionData

const stats = async () => {
  const { GET } = await import('@/app/api/admin/stats/route')
  return call(GET, { method: 'GET', path: '/api/admin/stats' })
}
const page = async () => (await import('@/app/(dashboard)/admin/page')).default()

beforeEach(async () => {
  await resetDatabase()
  t = await seedTrip('alice')
  who = await seedPersonas(t)
  const a = await prisma.user.create({ data: { email: 'admin@example.test', fullName: 'Ada Admin', isAdmin: true } })
  admin = { id: a.id, email: a.email }
  setSession(null)
})

describe('GET /api/admin/stats', () => {
  it('admin sees counts and recent signups', async () => {
    await prisma.rateLimit.create({ data: { key: `ai-assistant:${t.userId}`, windowStart: new Date(), count: 4 } })
    await prisma.rateLimit.create({ data: { key: `photo-upload:${t.userId}`, windowStart: new Date(), count: 9 } }) // not AI
    await prisma.rateLimit.create({ data: { key: `ai-assistant:${t.userId}`, windowStart: new Date(Date.now() - 3 * 86_400_000), count: 50 } }) // too old
    setSession(admin)
    const res = await stats()
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    const d = res.json.data
    expect(d.totals).toEqual({ users: 7, trips: 1, photoUploads: 1 })
    expect(d.last24h).toMatchObject({ signups: 7, trips: 1, photoUploads: 1, aiRequests: 4 })
    expect(d.recentSignups.length).toBe(7)
    expect(d.recentSignups[0]).toHaveProperty('email')
  })

  it('contains no private trip content', async () => {
    setSession(admin)
    const body = JSON.stringify((await stats()).json)
    for (const secret of ['Trip alice', 'Item alice', 'Booking alice', 'CONF-alice', 'Note alice', 'Doc alice', 'secret', 'Dinner alice', t.photoPath, 'storagePath', 'confirmationNumber'])
      expect(body, secret).not.toContain(secret)
  })

  it.each(['owner', 'editor', 'viewer', 'pending', 'removed', 'outsider'] as const)('non-admin %s is refused with 403', async (p) => {
    setSession(who[p])
    const res = await stats()
    expect(res.status).toBe(403)
    expect(res.json.data).toBeNull()
  })

  it('signed-out request is 401', async () => {
    expect((await stats()).status).toBe(401)
  })

  it('revoking admin takes effect immediately (read from the database each time)', async () => {
    setSession(admin)
    expect((await stats()).status).toBe(200)
    await prisma.user.update({ where: { id: admin.id }, data: { isAdmin: false } })
    expect((await stats()).status).toBe(403)
  })
})

describe('/admin page', () => {
  it('renders for an admin', async () => {
    setSession(admin)
    await expect(page()).resolves.toBeTruthy()
  })

  it.each(['owner', 'viewer', 'outsider'] as const)('is a 404 for non-admin %s', async (p) => {
    setSession(who[p])
    await expect(page()).rejects.toMatchObject({ digest: expect.stringMatching(/NEXT_HTTP_ERROR_FALLBACK;404/) })
  })

  it('is a 404 when signed out', async () => {
    setSession(null)
    await expect(page()).rejects.toMatchObject({ digest: expect.stringMatching(/NEXT_HTTP_ERROR_FALLBACK;404/) })
  })
})

describe('nobody can promote themselves', () => {
  const patch = async (body: unknown) => {
    const { PATCH } = await import('@/app/api/users/me/route')
    return call(PATCH, { method: 'PATCH', path: '/api/users/me', body })
  }

  it.each([{ isAdmin: true }, { isAdmin: true, fullName: 'Mallory' }, { is_admin: true }, { role: 'admin' }])('PATCH /api/users/me with %j leaves isAdmin false', async (body) => {
    setSession(who.owner)
    const res = await patch(body)
    expect(res.status).toBeLessThan(500)
    if (res.status === 200) expect(res.json.data.isAdmin).toBe(false)
    expect((await prisma.user.findUniqueOrThrow({ where: { id: who.owner.id } })).isAdmin).toBe(false)
    setSession(who.owner)
    expect((await stats()).status).toBe(403)
  })

  it('a first-time login creates a normal user', async () => {
    const { GET } = await import('@/app/api/users/me/route')
    setSession({ id: '11111111-1111-4111-8111-111111111111', email: 'new@example.test' })
    const res = await call(GET, { method: 'GET', path: '/api/users/me' })
    expect(res.json.data.isAdmin).toBe(false)
  })

  it('no admin route besides the stats one exists', async () => {
    const { readdirSync, statSync } = await import('node:fs')
    const { join } = await import('node:path')
    const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]))
    const files = walk(join(process.cwd(), 'src/app/api/admin')).map((f) => f.replace(/\\/g, '/').split('src/app/api/admin/')[1])
    expect(files).toEqual(['stats/route.ts'])
  })
})
