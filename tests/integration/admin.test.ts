// ============================================================
// Admin panel: who gets in (signed out, normal, suspended, admin) on every page
// and API, what each action does, the audit log, and what is never shown.
// ============================================================

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { prisma } from '@/lib/prisma'
import { load } from './load'
import { setSession } from './session'
import { call, resetDatabase, seedTrip, seedPersonas, type TripFixture, type Persona, type TestSessionData } from './fixtures'

let t: TripFixture
let who: Record<Persona, TestSessionData>
let admin: TestSessionData
let admin2: TestSessionData

const filesNamed = (dir: string, wanted: string): string[] => {
  const root = join(process.cwd(), dir)
  const walk = (d: string): string[] =>
    readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : n === wanted ? [relative(root, join(d, n)).replace(/\\/g, '/')] : []))
  return walk(root).sort()
}
const pages = filesNamed('src/app/admin', 'page.tsx').map((f) => f.replace(/\/?page\.tsx$/, ''))
const apis = filesNamed('src/app/api/admin', 'route.ts').map((f) => f.replace(/\/route\.ts$/, ''))

type Handler = Parameters<typeof call>[0]
/** call an admin API by its folder, e.g. api('PATCH', 'users/[userId]', {...}) */
async function api(method: string, route: string, opts: { id?: string; query?: string; body?: unknown } = {}) {
  const handlers = await load<Record<string, Handler>>(`src/app/api/admin/${route}/route.ts`)
  const param = /\[(\w+)\]/.exec(route)?.[1]
  return call(handlers[method], {
    method,
    path: `/api/admin/${route}${opts.query ? `?${opts.query}` : ''}`,
    params: param ? { [param]: opts.id ?? '00000000-0000-4000-8000-000000000000' } : {},
    body: opts.body,
  })
}
const userAction = (id: string, action: string) => api('PATCH', 'users/[userId]', { id, body: { action } })
const row = (id: string) => prisma.user.findUniqueOrThrow({ where: { id } })
const log = () => prisma.adminAuditLog.findMany({ orderBy: { createdAt: 'asc' } })

beforeEach(async () => {
  await resetDatabase()
  t = await seedTrip('alice')
  who = await seedPersonas(t)
  const mk = async (email: string) => {
    const u = await prisma.user.create({ data: { email, fullName: email.split('@')[0], isAdmin: true } })
    return { id: u.id, email }
  }
  admin = await mk('admin@example.test')
  admin2 = await mk('second@example.test')
  setSession(admin)
})

describe('who gets in', () => {
  it('covers the pages and APIs we expect (add new ones here on purpose)', () => {
    expect(pages).toEqual(['audit', '', 'places', 'reviews', 'system', 'trips', 'users'])
    expect(apis).toEqual([
      'activities/[activityId]', 'activities', 'audit', 'cities/[cityId]', 'cities', 'reviews/[reviewId]', 'reviews', 'stats', 'system', 'trips',
      'users/[userId]', 'users',
    ])
  })

  const notFound = expect.objectContaining({ digest: expect.stringMatching(/NEXT_HTTP_ERROR_FALLBACK;404/) })

  it.each([...pages.map((p) => [`/admin/${p}`, `${p ? `${p}/` : ''}page`]), ['the layout', 'layout']])('%s: admins only, 404 for everyone else', async (_n, file) => {
    const mod = await load<{ default: (p: object) => Promise<unknown> }>(`src/app/admin/${file}.tsx`)
    const open = () => mod.default({ children: null })

    await expect(open()).resolves.toBeTruthy()
    setSession(null)
    await expect(open()).rejects.toEqual(notFound)
    for (const p of ['owner', 'viewer', 'outsider'] as const) {
      setSession(who[p])
      await expect(open(), p).rejects.toEqual(notFound)
    }
    await prisma.user.update({ where: { id: who.owner.id }, data: { suspendedAt: new Date() } })
    setSession(who.owner)
    await expect(open(), 'suspended user').rejects.toEqual(notFound)
    await prisma.user.update({ where: { id: admin.id }, data: { suspendedAt: new Date() } })
    setSession(admin)
    await expect(open(), 'suspended admin').rejects.toEqual(notFound)
  })

  it.each(apis)('API %s: 401 signed out, 403 for everyone but admins, and nothing is changed', async (route) => {
    const handlers = await load<Record<string, unknown>>(`src/app/api/admin/${route}/route.ts`)
    const methods = ['GET', 'POST', 'PATCH', 'DELETE'].filter((m) => m in handlers)
    const body = (m: string) => (m === 'GET' ? undefined : { action: 'make-admin', hidden: true })
    const id = who.outsider.id
    for (const method of methods) {
      setSession(null)
      expect((await api(method, route, { id, body: body(method) })).status, method).toBe(401)
      for (const p of ['owner', 'editor', 'viewer', 'pending', 'removed', 'outsider'] as const) {
        setSession(who[p])
        const res = await api(method, route, { id, body: body(method) })
        expect(res.status, `${method} ${p}`).toBe(403)
        expect(res.json.data).toBeNull()
      }
      if (method === 'GET') {
        setSession(admin)
        expect((await api(method, route)).status).toBe(200)
      }
    }
    // (suspended users: suspension.test.ts runs every route)
    expect(await log()).toEqual([])
    expect((await row(id)).isAdmin).toBe(false)
  })

  it('losing admin takes effect on the next request', async () => {
    expect((await api('GET', 'stats')).status).toBe(200)
    await prisma.user.update({ where: { id: admin.id }, data: { isAdmin: false } })
    expect((await api('GET', 'stats')).status).toBe(403)
  })
})

describe('private trip content never leaves the server', () => {
  it('no admin list or number contains it', async () => {
    await prisma.itineraryItem.create({ data: { dayId: t.day1Id, title: 'Hidden spa visit', notes: 'secret item note' } })
    for (const route of apis.filter((a) => !a.includes('['))) {
      const res = await api('GET', route)
      expect(res.status, route).toBe(200)
      const body = JSON.stringify(res.json)
      for (const secret of ['Item alice', 'Booking alice', 'CONF-alice', 'Note alice', 'Doc alice', 'secret', 'Dinner alice', 'spa visit', t.photoPath, 'storagePath', 'confirmationNumber', 'totalBudget', 'inviteToken'])
        expect(body, `${route}: ${secret}`).not.toContain(secret)
      if (route !== 'trips') expect(body, route).not.toContain('Trip alice')
    }
  })

  it('trips list has exactly the agreed fields', async () => {
    const { items, total } = (await api('GET', 'trips')).json.data
    expect(total).toBe(1)
    expect(items[0]).toEqual({
      id: t.tripId, title: 'Trip alice', ownerName: 'User alice', ownerEmail: 'alice@example.test',
      startDate: '2027-06-01', endDate: '2027-06-02', status: 'DRAFT', memberCount: 3, // owner + editor + viewer, not pending/removed
    })
    expect((await api('GET', 'trips', { query: 'q=ALICE@' })).json.data.total).toBe(1)
    expect((await api('GET', 'trips', { query: 'q=nothing' })).json.data.total).toBe(0)
    expect((await api('GET', 'trips', { query: 'status=PLANNED' })).json.data.total).toBe(0)
  })
})

describe('overview', () => {
  it('counts, growth, popular cities and activity', async () => {
    await prisma.rateLimit.create({ data: { key: `ai-assistant:${t.userId}`, windowStart: new Date(), count: 4 } })
    await prisma.rateLimit.create({ data: { key: `ai-assistant:${t.userId}`, windowStart: new Date(Date.now() - 3 * 86_400_000), count: 50 } }) // too old
    const city = await prisma.city.create({ data: { name: 'Lisbon', country: 'Portugal', countryCode: 'PT' } })
    await prisma.itineraryDay.updateMany({ where: { tripId: t.tripId }, data: { cityId: city.id } }) // 2 days, 1 trip
    await prisma.placeReview.create({ data: { userId: t.userId, authorName: 'A', placeName: 'Belem Tower', rating: 5, comment: 'c' } })
    await prisma.user.create({ data: { email: 'old@example.test', createdAt: new Date(Date.now() - 10 * 86_400_000) } })

    const res = await api('GET', 'stats', { query: 'days=7' })
    expect(res.status, JSON.stringify(res.json)).toBe(200)
    const d = res.json.data
    expect(d.totals).toEqual({ users: 9, trips: 1, photos: 1, reviews: 1 })
    expect(d.last24h).toEqual({ users: 8, trips: 1, photos: 1, reviews: 1, aiRequests: 4 })
    expect(d.growth.users).toMatchObject({ total: 8, previousTotal: 1 })
    expect(d.growth.users.points).toHaveLength(7)
    expect(d.popularCities).toEqual([{ id: city.id, name: 'Lisbon', country: 'Portugal', trips: 1 }])
    expect(d.recentActivity.map((a: { kind: string }) => a.kind)).toContain('review')
    expect((await api('GET', 'stats', { query: 'days=90' })).json.data.growth.trips.points).toHaveLength(13)
    expect((await api('GET', 'stats', { query: 'days=5' })).status).toBe(400)
  })
})

describe('users list', () => {
  it('searches, filters, sorts and pages', async () => {
    const get = async (query: string) => (await api('GET', 'users', { query })).json.data
    expect((await get('q=ALICE@example')).items).toEqual([
      expect.objectContaining({ email: 'alice@example.test', tripCount: 1, isAdmin: false, suspendedAt: null, isMe: false }),
    ])
    expect((await get('filter=admins')).total).toBe(2)
    expect((await get('q=admin@')).items[0].isMe).toBe(true)
    expect((await get('sort=trips')).items[0].email).toBe('alice@example.test')
    await userAction(who.viewer.id, 'suspend')
    expect((await get('filter=suspended')).items.map((u: { id: string }) => u.id)).toEqual([who.viewer.id])
    expect((await get('filter=active')).total).toBe(7)

    await prisma.user.createMany({ data: Array.from({ length: 30 }, (_, i) => ({ email: `bulk${i}@example.test` })) })
    const [one, two] = [await get('q=bulk'), await get('q=bulk&page=2')]
    expect([one.items.length, two.items.length, one.total, one.pageCount]).toEqual([25, 5, 30, 2])
    expect(new Set([...one.items, ...two.items].map((u: { id: string }) => u.id)).size).toBe(30)
    for (const bad of ['page=0', 'page=x', 'sort=password', 'filter=x', `q=${'x'.repeat(101)}`])
      expect((await api('GET', 'users', { query: bad })).status, bad).toBe(400)
  })
})

describe('suspend, restore, make admin, remove admin', () => {
  it('each works, is refused when repeated, and is logged: who, what, when', async () => {
    const id = who.outsider.id
    const steps = [['suspend', 'USER_SUSPENDED'], ['restore', 'USER_RESTORED'], ['make-admin', 'ADMIN_GRANTED'], ['remove-admin', 'ADMIN_REMOVED']] as const
    for (const [action] of steps) {
      const res = await userAction(id, action)
      expect(res.status, JSON.stringify(res.json)).toBe(200)
      const now = await row(id)
      expect(Boolean(now.suspendedAt)).toBe(action === 'suspend')
      expect(now.isAdmin).toBe(action === 'make-admin')
      expect((await userAction(id, action)).status, `${action} twice`).toBe(409)
    }
    const entries = await log()
    expect(entries.map((e) => e.action)).toEqual(steps.map(([, logged]) => logged))
    expect(entries[0]).toMatchObject({ actorId: admin.id, actorEmail: admin.email, targetType: 'USER', targetId: id, targetLabel: who.outsider.email })
    expect(Date.now() - entries[0].createdAt.getTime()).toBeLessThan(60_000)
  })

  it('nobody can suspend or demote themselves', async () => {
    expect((await userAction(admin.id, 'suspend')).status).toBe(409)
    expect((await userAction(admin.id, 'remove-admin')).status).toBe(409)
    expect(await row(admin.id)).toMatchObject({ isAdmin: true, suspendedAt: null })
    expect(await log()).toEqual([])
  })

  it('an admin can suspend another admin, who then loses the admin API too', async () => {
    expect((await userAction(admin2.id, 'suspend')).status).toBe(200)
    setSession(admin2)
    expect((await userAction(admin.id, 'suspend')).status).toBe(403)
    setSession(admin)
    expect((await userAction(admin2.id, 'remove-admin')).status).toBe(200) // allowed: not an active admin
  })

  it('a suspended user must be restored before becoming an admin', async () => {
    await userAction(who.viewer.id, 'suspend')
    expect((await userAction(who.viewer.id, 'make-admin')).status).toBe(409)
  })

  it('two admins removing each other at the same moment: exactly one wins', async () => {
    const { runAdminAction } = await import('@/lib/admin/actions')
    const demote = (actor: string, target: string) =>
      runAdminAction(actor, async (tx) => {
        await tx.user.update({ where: { id: target }, data: { isAdmin: false } })
        await new Promise((r) => setTimeout(r, 100)) // keep the first one open while the second arrives
        return { result: true, audit: { action: 'ADMIN_REMOVED', targetType: 'USER', targetId: target, targetLabel: target } }
      })
    for (let round = 0; round < 3; round++) {
      await prisma.user.updateMany({ where: { id: { in: [admin.id, admin2.id] } }, data: { isAdmin: true } })
      const results = await Promise.allSettled([demote(admin.id, admin2.id), demote(admin2.id, admin.id)])
      expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected'])
      expect(await prisma.user.count({ where: { isAdmin: true } })).toBe(1)
    }
    expect(await log()).toHaveLength(3)
  })

  it('if the audit entry cannot be saved, the action does not happen', async () => {
    const { runAdminAction } = await import('@/lib/admin/actions')
    await expect(
      runAdminAction(admin.id, async (tx) => {
        await tx.user.update({ where: { id: who.viewer.id }, data: { suspendedAt: new Date() } })
        return { result: 1, audit: { action: 'USER_SUSPENDED', targetType: 'USER', targetId: null as unknown as string, targetLabel: 'x' } }
      })
    ).rejects.toThrow()
    expect((await row(who.viewer.id)).suspendedAt).toBeNull()
  })

  it('refuses unknown users, unknown actions and extra fields', async () => {
    expect((await userAction('00000000-0000-4000-8000-000000000000', 'suspend')).status).toBe(404)
    for (const body of [{ action: 'delete' }, { action: 'impersonate' }, {}, { action: 'suspend', isAdmin: true }])
      expect((await api('PATCH', 'users/[userId]', { id: who.viewer.id, body })).status, JSON.stringify(body)).toBe(400)
    const handlers = await import('@/app/api/admin/users/[userId]/route')
    expect(Object.keys(handlers)).toEqual(['PATCH']) // no DELETE
  })
})

describe('the last admin', () => {
  const deleteMe = async () => call((await import('@/app/api/users/me/route')).DELETE, { method: 'DELETE', path: '/api/users/me' })

  it("can't delete their own account; others can", async () => {
    await userAction(admin2.id, 'suspend') // a suspended admin doesn't count
    expect((await deleteMe()).status).toBe(409)
    expect((await row(admin.id)).isAdmin).toBe(true)
    await userAction(admin2.id, 'restore')
    expect((await deleteMe()).status).toBe(200)
    // Their audit entries survive them
    expect((await log()).map((e) => e.actorEmail)).toEqual([admin.email, admin.email])
    setSession(who.owner)
    expect((await deleteMe()).status).toBe(200)
  })

  it('two admins deleting themselves at once: exactly one is refused', async () => {
    const { DELETE } = await import('@/app/api/users/me/route')
    const run = async (s: TestSessionData) => {
      setSession(s)
      const response = call(DELETE, { method: 'DELETE', path: '/api/users/me' })
      await new Promise((r) => setImmediate(r)) // it has read its session; the next one may set another
      return { response }
    }
    const [a, b] = [await run(admin), await run(admin2)]
    expect([(await a.response).status, (await b.response).status].sort()).toEqual([200, 409])
    expect(await prisma.user.count({ where: { isAdmin: true } })).toBe(1)
  })
})

describe('nobody can promote themselves', () => {
  it.each([{ isAdmin: true }, { isAdmin: true, fullName: 'Mallory' }, { is_admin: true }, { role: 'admin' }, { suspendedAt: null }])('PATCH /api/users/me with %j', async (body) => {
    const { PATCH } = await import('@/app/api/users/me/route')
    setSession(who.owner)
    const res = await call(PATCH, { method: 'PATCH', path: '/api/users/me', body })
    expect(res.status).toBeLessThan(500)
    if (res.status === 200) expect(res.json.data.isAdmin).toBe(false)
    expect((await row(who.owner.id)).isAdmin).toBe(false)
  })

  it('a first-time login creates a normal user', async () => {
    const { GET } = await import('@/app/api/users/me/route')
    setSession({ id: '11111111-1111-4111-8111-111111111111', email: 'new@example.test' })
    expect((await call(GET, { method: 'GET', path: '/api/users/me' })).json.data.isAdmin).toBe(false)
  })
})

describe('reviews', () => {
  it('hide, show and delete; the log never keeps the text', async () => {
    const r = await prisma.placeReview.create({ data: { userId: t.userId, authorName: 'Al', placeName: 'Old Pier', rating: 1, comment: 'rude words' } })
    const publicList = async () => (await call((await import('@/app/api/reviews/route')).GET, { method: 'GET', path: '/api/reviews' })).json.data
    const patch = (hidden: unknown) => api('PATCH', 'reviews/[reviewId]', { id: r.id, body: { hidden } })

    expect(await publicList()).toHaveLength(1)
    expect((await patch(true)).status).toBe(200)
    expect((await patch(true)).status).toBe(409)
    expect(await publicList()).toHaveLength(0)
    expect((await api('GET', 'reviews', { query: 'visibility=hidden&q=rude' })).json.data.items[0]).toMatchObject({ id: r.id, authorEmail: 'alice@example.test' })
    expect((await patch(false)).status).toBe(200)
    expect(await publicList()).toHaveLength(1)
    expect((await patch('yes')).status).toBe(400)
    expect((await api('DELETE', 'reviews/[reviewId]', { id: r.id })).status).toBe(200)
    expect((await api('DELETE', 'reviews/[reviewId]', { id: r.id })).status).toBe(404)
    expect(await prisma.placeReview.count()).toBe(0)

    const entries = await log()
    expect(entries.map((e) => e.action)).toEqual(['REVIEW_HIDDEN', 'REVIEW_SHOWN', 'REVIEW_DELETED'])
    expect(entries[2]).toMatchObject({ targetLabel: 'Review of Old Pier', details: { author: 'alice@example.test', rating: 1 } })
    expect(JSON.stringify(entries)).not.toContain('rude')
  })
})

describe('cities and activities', () => {
  const lisbon = { name: 'Lisbon', country: 'Portugal', countryCode: 'pt', description: '', imageUrl: 'https://example.test/a.jpg', latitude: 38.7, longitude: -9.1, timezone: 'Europe/Lisbon' }
  const addCity = async (over = {}) => api('POST', 'cities', { body: { ...lisbon, ...over } })
  const addActivity = async (cityId: string, over = {}) => api('POST', 'activities', { body: { cityId, name: 'Tram 28', category: 'SIGHTSEEING', estimatedCost: 3.2, ...over } })
  const pub = async (file: string, path: string, params = {}) => {
    const { GET } = await load<{ GET: Handler }>(`src/app/api/${file}/route.ts`)
    return call(GET, { method: 'GET', path, params })
  }

  it('adds and edits, logging only what changed', async () => {
    const res = await addCity()
    expect(res.status, JSON.stringify(res.json)).toBe(201)
    const id = res.json.data.id
    expect(await prisma.city.findUnique({ where: { id } })).toMatchObject({ countryCode: 'PT', description: null, timezone: 'Europe/Lisbon' })
    expect((await addCity({ name: 'LISBON' })).status).toBe(409)
    const patch = (body: unknown) => api('PATCH', 'cities/[cityId]', { id, body })
    expect((await patch(lisbon)).status).toBe(400) // nothing changed
    expect((await patch({ ...lisbon, latitude: 38.71, description: 'Hills' })).status).toBe(200)

    const act = await addActivity(id)
    expect(act.status, JSON.stringify(act.json)).toBe(201)
    expect((await addActivity(id)).status).toBe(409)
    expect((await api('PATCH', 'activities/[activityId]', { id: act.json.data.id, body: { cityId: id, name: 'Tram 28', category: 'SIGHTSEEING', estimatedCost: 3.5 } })).status).toBe(200)
    expect((await log()).map((e) => [e.action, e.targetLabel, e.details])).toEqual([
      ['CITY_ADDED', 'Lisbon, Portugal', null],
      ['CITY_EDITED', 'Lisbon, Portugal', { changed: expect.arrayContaining(['latitude', 'description']) }],
      ['ACTIVITY_ADDED', 'Tram 28 (Lisbon)', null],
      ['ACTIVITY_EDITED', 'Tram 28 (Lisbon)', { changed: ['estimatedCost'] }],
    ])
    expect((await api('GET', 'cities', { query: 'view=options' })).json.data).toEqual([{ id, name: 'Lisbon', country: 'Portugal' }])
  })

  it.each([
    [{ name: '' }, 'name'], [{ countryCode: 'PRT' }, 'countryCode'], [{ latitude: 91 }, 'latitude'], [{ longitude: null }, 'latitude'],
    [{ imageUrl: 'javascript:alert(1)' }, 'imageUrl'], [{ imageUrl: 'http://x.test/a.jpg' }, 'imageUrl'], [{ timezone: 'Mars/Base' }, 'timezone'], [{ hiddenAt: 'x' }, 'hiddenAt'],
  ])('refuses a city with %j and names the field', async (over, field) => {
    const res = await addCity(over)
    expect(res.status).toBe(400)
    expect(res.json.error).toContain(field)
    expect(await prisma.city.count()).toBe(0)
  })

  it('hiding: gone from the public lists and cannot be added, but trips keep it', async () => {
    const city = (await addCity()).json.data.id
    const activity = (await addActivity(city)).json.data.id
    await prisma.itineraryDay.update({ where: { id: t.day1Id }, data: { cityId: city } })
    await prisma.savedDestination.create({ data: { userId: admin.id, cityId: city } })
    const seen = async () => ({
      cities: (await pub('cities', '/api/cities')).json.data.total,
      city: (await pub('cities/[cityId]', '/x', { cityId: city })).status,
      cityActivities: (await pub('cities/[cityId]/activities', '/x', { cityId: city })).json.data?.total ?? 'gone',
      activities: (await pub('activities', '/api/activities')).json.data.total,
      saved: (await pub('saved-destinations', '/api/saved-destinations')).json.data.total,
    })
    const hideActivity = (hidden: boolean) => api('PATCH', 'activities/[activityId]', { id: activity, body: { hidden } })
    const hideCity = (hidden: boolean) => api('PATCH', 'cities/[cityId]', { id: city, body: { hidden } })
    const addToTrip = async () => {
      setSession(t.session)
      const { POST } = await import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/items/route')
      const status = (await call(POST, { method: 'POST', params: { tripId: t.tripId, dayId: t.day1Id }, body: { title: 'Tram', activityId: activity } })).status
      setSession(admin)
      return status
    }

    expect(await seen()).toEqual({ cities: 1, city: 200, cityActivities: 1, activities: 1, saved: 1 })
    expect(await addToTrip()).toBe(201)
    await hideActivity(true)
    expect(await seen()).toEqual({ cities: 1, city: 200, cityActivities: 0, activities: 0, saved: 1 })
    expect(await addToTrip()).toBe(400)
    await hideActivity(false)
    expect((await hideCity(true)).status).toBe(200)
    expect(await seen()).toEqual({ cities: 0, city: 404, cityActivities: 'gone', activities: 0, saved: 0 })
    expect(await addToTrip()).toBe(400)

    // The trip that uses it still shows it, and can still be edited; a second day can't start using it
    setSession(t.session)
    const itinerary = await pub('trips/[tripId]/itinerary', '/x', { tripId: t.tripId })
    expect(JSON.stringify(itinerary.json)).toContain('Lisbon')
    const { PATCH } = await import('@/app/api/trips/[tripId]/itinerary/days/[dayId]/route')
    const day2 = (await prisma.itineraryDay.findFirstOrThrow({ where: { tripId: t.tripId, dayNumber: 2 } })).id
    const setDay = async (dayId: string) => (await call(PATCH, { method: 'PATCH', params: { tripId: t.tripId, dayId }, body: { cityId: city, notes: 'n' } })).status
    expect(await setDay(t.day1Id)).toBe(200)
    expect(await setDay(day2)).toBe(400)

    setSession(admin)
    await hideCity(false)
    expect(await seen()).toEqual({ cities: 1, city: 200, cityActivities: 1, activities: 1, saved: 1 })
  })

  it('deletes only what nothing uses', async () => {
    const city = (await addCity()).json.data.id
    const activity = (await addActivity(city)).json.data.id
    const delCity = () => api('DELETE', 'cities/[cityId]', { id: city })
    const delActivity = () => api('DELETE', 'activities/[activityId]', { id: activity })

    const item = await prisma.itineraryItem.create({ data: { dayId: t.day1Id, title: 'x', activityId: activity } })
    expect((await delActivity()).status).toBe(409)
    await prisma.itineraryItem.delete({ where: { id: item.id } })
    expect((await delCity()).status).toBe(409) // still has an activity
    expect((await delActivity()).status).toBe(200)

    await prisma.itineraryDay.update({ where: { id: t.day1Id }, data: { cityId: city } })
    expect((await delCity()).status).toBe(409)
    await prisma.itineraryDay.update({ where: { id: t.day1Id }, data: { cityId: null } })
    const saved = await prisma.savedDestination.create({ data: { userId: t.userId, cityId: city } })
    expect((await delCity()).status).toBe(409)
    expect(await prisma.savedDestination.count()).toBe(1)
    await prisma.savedDestination.delete({ where: { id: saved.id } })
    expect((await delCity()).status).toBe(200)
    expect((await delCity()).status).toBe(404)
    expect((await log()).map((e) => e.action)).toEqual(['CITY_ADDED', 'ACTIVITY_ADDED', 'ACTIVITY_DELETED', 'CITY_DELETED'])
  })
})

describe('system', () => {
  it('says yes or no and never shows a key', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'gem-key-value')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-key-value')
    const on = await api('GET', 'system')
    expect(on.json.data).toMatchObject({ database: { ok: true, latestMigration: '7_master_admin', failedMigrations: 0 }, ai: { configured: true }, storage: { serverKeyConfigured: true, bucketReady: false } })
    expect(JSON.stringify(on.json)).not.toMatch(/key-value/)
    vi.stubEnv('GEMINI_API_KEY', '')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '')
    expect((await api('GET', 'system')).json.data).toMatchObject({ ai: { configured: false }, storage: { serverKeyConfigured: false } })
    vi.unstubAllEnvs()
  })

  it('lists only recent counters that went over their limit', async () => {
    const at = (h: number) => new Date(Date.now() - h * 3_600_000)
    await prisma.rateLimit.createMany({ data: [
      { key: `ai-assistant:${t.userId}`, windowStart: at(1), count: 13 },
      { key: `photo-upload:${t.userId}`, windowStart: at(1), count: 20 }, // exactly at the limit: nothing refused
      { key: `invite-create:${t.userId}`, windowStart: at(30), count: 99 }, // too old
      { key: 'booking-parse:gone', windowStart: at(2), count: 31 },
    ] })
    const hits = (await api('GET', 'system')).json.data.rateLimitHits
    expect(hits.map((h: Record<string, unknown>) => [h.who, h.blocked, h.limit])).toEqual([['alice@example.test', 3, 10], ['Deleted user', 1, 30]])
  })
})

describe('audit log page', () => {
  it('newest first, with search and filter, and no way to change it', async () => {
    await userAction(who.viewer.id, 'suspend')
    await userAction(who.viewer.id, 'restore')
    const get = async (query = '') => (await api('GET', 'audit', { query })).json.data
    expect((await get()).items.map((e: { action: string }) => e.action)).toEqual(['USER_RESTORED', 'USER_SUSPENDED'])
    expect((await get('action=USER_SUSPENDED')).total).toBe(1)
    expect((await get(`q=${who.viewer.email}`)).total).toBe(2)
    expect((await get('q=nobody')).total).toBe(0)
    expect(Object.keys(await import('@/app/api/admin/audit/route'))).toEqual(['GET'])
  })
})
