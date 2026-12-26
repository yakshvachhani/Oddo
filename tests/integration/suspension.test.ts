// ============================================================
// A suspended user is refused by EVERY signed-in API route on the next request.
// The routes are found on disk, so one added later is tested automatically.
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest'
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { load } from './load'
import { setSession } from './session'
import { call, resetDatabase, seedTrip, type TripFixture } from './fixtures'

const API = join(process.cwd(), 'src/app/api')
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : name === 'route.ts' ? [path] : []
  })
const routes = walk(API).map((f) => relative(API, f).replace(/\\/g, '/').replace(/\/route\.ts$/, ''))
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

/** The only route that works without signing in at all. */
const PUBLIC = new Set(['GET share/[shareToken]'])

type Handler = Parameters<typeof call>[0]
let t: TripFixture

beforeEach(async () => {
  await resetDatabase()
  t = await seedTrip('alice')
})

async function hit(route: string, method: string) {
  const handlers = await load<Record<string, Handler>>(`src/app/api/${route}/route.ts`)
  const ids = t as unknown as Record<string, string>
  const named: Record<string, string> = {
    tripId: t.tripId, dayId: t.day1Id, itemId: ids.itemId, shareToken: ids.shareToken ?? 'sharetoken000001', userId: t.userId,
  }
  const params = Object.fromEntries([...route.matchAll(/\[(\w+)\]/g)].map(([, p]) => [p, named[p] ?? ids[p] ?? '00000000-0000-4000-8000-000000000000']))
  if (route === 'photos/upload') {
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(4)], { type: 'image/jpeg' }), 'a.jpg')
    const res = await handlers[method](new NextRequest('http://localhost/api/photos/upload', { method, body: form }), { params: Promise.resolve({}) })
    return { status: res.status, json: await res.json(), headers: res.headers }
  }
  return call(handlers[method], { method, path: `/api/${route}`, params, body: method === 'GET' ? undefined : {} })
}

describe('every API route', () => {
  it('finds the routes', () => expect(routes.length).toBeGreaterThan(50))

  it.each(routes)('%s refuses a suspended user (and works out who is signed out)', async (route) => {
    const handlers = await load<Record<string, unknown>>(`src/app/api/${route}/route.ts`)
    const methods = METHODS.filter((m) => m in handlers)
    expect(methods.length).toBeGreaterThan(0)
    // Even a suspended admin
    await prisma.user.update({ where: { id: t.userId }, data: { suspendedAt: new Date(), isAdmin: true } })

    for (const method of methods) {
      if (PUBLIC.has(`${method} ${route}`)) continue
      setSession(t.session)
      const res = await hit(route, method)
      expect(res.status, `${method} ${route}: ${JSON.stringify(res.json)}`).toBe(403)
      expect(res.headers.get('X-Error-Code'), `${method} ${route}`).toBe('ACCOUNT_SUSPENDED')
      expect(res.json.data).toBeNull()

      setSession(null)
      expect((await hit(route, method)).status, `signed out: ${method} ${route}`).toBe(401)
    }
    // Nothing was changed on the way
    expect(await prisma.trip.count()).toBe(1)
    expect((await prisma.user.findUniqueOrThrow({ where: { id: t.userId } })).suspendedAt).not.toBeNull()
  })
})

describe('around a suspension', () => {
  const me = async () => call((await import('@/app/api/users/me/route')).GET, { method: 'GET', path: '/api/users/me' })
  const suspended = (on: boolean) => prisma.user.update({ where: { id: t.userId }, data: { suspendedAt: on ? new Date() : null } })
  const member = async () => {
    const u = await prisma.user.create({ data: { email: 'mate@example.test' } })
    await prisma.tripMember.create({ data: { tripId: t.tripId, email: u.email, role: 'EDITOR', status: 'ACCEPTED', userId: u.id } })
    return { id: u.id, email: u.email }
  }

  it('takes effect on the very next request and lifts just as fast', async () => {
    setSession(t.session)
    expect((await me()).status).toBe(200)
    await suspended(true)
    expect((await me()).status).toBe(403)
    await suspended(false)
    expect((await me()).status).toBe(200)
  })

  it('co-travellers keep access to the suspended owner\'s trip', async () => {
    const mate = await member()
    await suspended(true)
    setSession(mate)
    const { GET } = await import('@/app/api/trips/[tripId]/route')
    expect((await call(GET, { method: 'GET', params: { tripId: t.tripId } })).status).toBe(200)
  })

  it('public share links stop (view and copy) and come back', async () => {
    const mate = await member()
    await prisma.tripShare.create({ data: { tripId: t.tripId, shareToken: 'suspendshare0001' } })
    const { GET } = await import('@/app/api/share/[shareToken]/route')
    const { POST } = await import('@/app/api/share/[shareToken]/copy/route')
    const params = { shareToken: 'suspendshare0001' }
    const view = () => call(GET, { method: 'GET', params })
    const copy = () => { setSession(mate); return call(POST, { method: 'POST', params }) }

    const before = await view()
    expect(before.status, JSON.stringify(before.json)).toBe(200)
    expect(JSON.stringify(before.json)).not.toContain('suspendedAt')
    await suspended(true)
    expect((await view()).status).toBe(404)
    expect((await copy()).status).toBe(404)
    await suspended(false)
    expect((await view()).status).toBe(200)
    expect((await copy()).status).toBe(201)
  })

  it('/suspended page: shown when suspended, otherwise sent on', async () => {
    const page = async () => (await import('@/app/suspended/page')).default()
    const redirect = (to: string) => expect.objectContaining({ digest: expect.stringContaining(`;${to};`) })
    setSession(null)
    await expect(page()).rejects.toEqual(redirect('/login'))
    setSession(t.session)
    await expect(page()).rejects.toEqual(redirect('/dashboard'))
    await suspended(true)
    await expect(page()).resolves.toBeTruthy()
  })
})
