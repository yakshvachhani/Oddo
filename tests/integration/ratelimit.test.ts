// ============================================================
// Rate limiting: per-user, Postgres-backed, 429 + Retry-After.
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, callForm, resetDatabase, seedTrip, type TripFixture } from './fixtures'
import { AI_ASSISTANT_LIMIT, PHOTO_UPLOAD_LIMIT } from '@/lib/rateLimit'
import { NextRequest } from 'next/server'

const aiRoute = () => import('@/app/api/ai/assistant/route')
const uploadRoute = () => import('@/app/api/photos/upload/route')

const aiBody = {
  destinations: ['Paris'],
  durationDays: 1,
  budgetTier: 'MODERATE',
  travelStyle: 'CULTURAL',
  groupType: 'SOLO',
}

let a: TripFixture
let b: TripFixture

beforeEach(async () => {
  await resetDatabase()
  delete process.env.GEMINI_API_KEY // smart-engine path: no network
  a = await seedTrip('alice')
  b = await seedTrip('bob')
  setSession(a.session)
})

// Raw call so we can read response headers
async function aiRaw() {
  const { POST } = await aiRoute()
  const req = new NextRequest('http://localhost/api/ai/assistant', {
    method: 'POST',
    body: JSON.stringify(aiBody),
    headers: { 'Content-Type': 'application/json' },
  })
  const res = await POST(req, { params: {} })
  return { status: res.status, retryAfter: res.headers.get('Retry-After'), json: await res.json() }
}

describe('/api/ai/assistant rate limit', () => {
  it('allows up to the limit, then 429 with Retry-After and a clear message', async () => {
    for (let i = 0; i < AI_ASSISTANT_LIMIT.limit; i++) {
      expect((await aiRaw()).status).toBe(200)
    }
    const blocked = await aiRaw()
    expect(blocked.status).toBe(429)
    const wait = Number(blocked.retryAfter)
    expect(wait).toBeGreaterThanOrEqual(1)
    expect(wait).toBeLessThanOrEqual(AI_ASSISTANT_LIMIT.windowSeconds)
    expect(blocked.json.error).toMatch(/limit of 10 AI itinerary requests per 10 minutes/)
    expect(blocked.json.error).toMatch(/try again in \d+ (second|minute)/i)
  })

  it('counts per user: one user hitting the limit does not block another', async () => {
    for (let i = 0; i <= AI_ASSISTANT_LIMIT.limit; i++) await aiRaw()
    expect((await aiRaw()).status).toBe(429)
    setSession(b.session)
    expect((await aiRaw()).status).toBe(200)
  })

  it('is atomic under concurrency (shared Postgres counter, not per-process memory)', async () => {
    const results = await Promise.all(Array.from({ length: 25 }, () => aiRaw()))
    expect(results.filter((r) => r.status === 200)).toHaveLength(AI_ASSISTANT_LIMIT.limit)
    expect(results.filter((r) => r.status === 429)).toHaveLength(25 - AI_ASSISTANT_LIMIT.limit)
  })

  it('counters live in the database: a fresh module instance sees the same count', async () => {
    for (let i = 0; i < AI_ASSISTANT_LIMIT.limit; i++) await aiRaw()
    // Simulate another server instance: fresh module graph, same database
    const { vi } = await import('vitest')
    vi.resetModules()
    const { enforceRateLimit } = await import('@/lib/rateLimit')
    await expect(enforceRateLimit(a.userId, AI_ASSISTANT_LIMIT)).rejects.toMatchObject({ statusCode: 429 })
  })

  it('starts a fresh allowance when the window has passed', async () => {
    for (let i = 0; i <= AI_ASSISTANT_LIMIT.limit; i++) await aiRaw()
    expect((await aiRaw()).status).toBe(429)
    await prisma.$executeRaw`UPDATE rate_limits SET window_start = window_start - interval '1 hour'`
    expect((await aiRaw()).status).toBe(200)
  })

  it('still requires login before counting anything', async () => {
    setSession(null)
    expect((await aiRaw()).status).toBe(401)
    expect(await prisma.rateLimit.count()).toBe(0)
  })
})

describe('/api/photos/upload rate limit', () => {
  const upload = async (tripId?: string) => {
    const { POST } = await uploadRoute()
    const file = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' })
    return callForm(POST, { file, placeName: 'Spot', ...(tripId ? { tripId } : {}) })
  }

  it('allows up to the limit, then 429', async () => {
    for (let i = 0; i < PHOTO_UPLOAD_LIMIT.limit; i++) {
      expect((await upload(a.tripId)).status).toBe(201)
    }
    const blocked = await upload(a.tripId)
    expect(blocked.status).toBe(429)
    expect(blocked.json.error).toMatch(/limit of 20 photo uploads per hour/)
  })

  it('has its own counter, separate from the AI limit', async () => {
    for (let i = 0; i <= AI_ASSISTANT_LIMIT.limit; i++) await aiRaw()
    expect((await aiRaw()).status).toBe(429)
    expect((await upload(a.tripId)).status).toBe(201)
  })

  it('does not count a request rejected for lack of trip access', async () => {
    expect((await upload(b.tripId)).status).toBe(403)
    expect(await prisma.rateLimit.count()).toBe(0)
  })
})
