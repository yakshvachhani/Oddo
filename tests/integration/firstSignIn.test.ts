// A first Google sign-in has no app user yet: the first API calls (made in parallel) create exactly one.

import { describe, it, expect, beforeAll } from 'vitest'
import { prisma } from '@/lib/prisma'
import { setSession } from './session'
import { call, resetDatabase } from './fixtures'

beforeAll(resetDatabase)

describe('first sign-in', () => {
  it('creates one app user from parallel first requests', async () => {
    const me = await import('@/app/api/users/me/route')
    const trips = await import('@/app/api/trips/route')
    for (let round = 0; round < 5; round++) {
      const id = `aaaaaaaa-0000-4000-8000-00000000000${round}`
      const email = `google${round}@example.test`
      setSession({ id, email })
      const results = await Promise.all(
        Array.from({ length: 8 }, (_, i) =>
          i % 2
            ? call(trips.GET, { method: 'GET', path: '/api/trips' })
            : call(me.GET, { method: 'GET', path: '/api/users/me' })
        )
      )
      expect(results.map((r) => r.status)).toEqual(Array(8).fill(200))
      expect(await prisma.user.count({ where: { email } })).toBe(1)
    }
  })
})
