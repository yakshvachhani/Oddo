import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'

type UserRow = {
  id: string
  email: string
  suspendedAt: Date | null
}

type MockAuthUser = {
  id: string
  email?: string
  email_confirmed_at?: string | null
  app_metadata?: Record<string, unknown>
  user_metadata?: Record<string, unknown>
} | null

const state = {
  authUser: null as MockAuthUser,
  users: [] as UserRow[],
  authUsersIds: new Set<string>(),
  txCalls: 0,
  userUpdates: 0,
  noteUpdates: [] as Array<{ where: unknown; data: unknown }>,
  docUpdates: [] as Array<{ where: unknown; data: unknown }>,
  journalUpdates: [] as Array<{ where: unknown; data: unknown }>,
  memberUpdates: [] as Array<{ where: unknown; data: unknown }>,
  rawQueries: [] as Array<{ strings: string[]; values: unknown[] }>,
  rawExecs: [] as Array<{ strings: string[]; values: unknown[] }>,
  lockChain: Promise.resolve(),
}

function makeClient(locked = false) {
  const client = {
    user: {
      findUnique: async ({ where }: { where: { id: string } }) => {
        const found = state.users.find((u) => u.id === where.id)
        return found ? { id: found.id, suspendedAt: found.suspendedAt } : null
      },
      findMany: async ({ where }: { where: { email: { equals: string; mode?: string } } }) => {
        const target = where.email.equals.toLowerCase()
        return state.users
          .filter((u) => u.email.toLowerCase() === target)
          .map((u) => ({ id: u.id }))
      },
      create: async ({ data }: { data: { id: string; email: string } }) => {
        if (state.users.some((u) => u.id === data.id || u.email === data.email)) {
          const err = new Error('Unique constraint failed') as Error & { code: string }
          err.code = 'P2002'
          throw err
        }
        const row: UserRow = { id: data.id, email: data.email, suspendedAt: null }
        state.users.push(row)
        return { suspendedAt: row.suspendedAt }
      },
      update: async ({ where, data }: { where: { id: string }; data: { id: string } }) => {
        state.userUpdates += 1
        const row = state.users.find((u) => u.id === where.id)
        if (!row) throw new Error(`Missing user ${where.id}`)
        row.id = data.id
        return { id: row.id }
      },
    },
    travelNote: {
      updateMany: async (args: { where: unknown; data: unknown }) => {
        state.noteUpdates.push(args)
        return { count: 0 }
      },
    },
    travelDocument: {
      updateMany: async (args: { where: unknown; data: unknown }) => {
        state.docUpdates.push(args)
        return { count: 0 }
      },
    },
    journalEntry: {
      updateMany: async (args: { where: unknown; data: unknown }) => {
        state.journalUpdates.push(args)
        return { count: 0 }
      },
    },
    tripMember: {
      updateMany: async (args: { where: unknown; data: unknown }) => {
        state.memberUpdates.push(args)
        return { count: 0 }
      },
    },
    $executeRaw: async (strings: TemplateStringsArray, ...values: unknown[]) => {
      state.rawExecs.push({ strings: [...strings], values })
      if (!locked) return 0
      return 0
    },
    $queryRaw: async (strings: TemplateStringsArray, ...values: unknown[]) => {
      state.rawQueries.push({ strings: [...strings], values })
      const sql = strings.join('?')
      if (sql.includes('FROM auth.users')) {
        const checkedId = String(values[0])
        return [{ exists: state.authUsersIds.has(checkedId) }]
      }
      return []
    },
  }
  return client
}

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: async () => ({
    auth: {
      getUser: async () => ({
        data: { user: state.authUser },
        error: state.authUser ? null : { message: 'Auth session missing!' },
      }),
    },
  }),
}))

vi.mock('@/lib/prisma', () => {
  const base = makeClient(false)
  return {
    prisma: {
      ...base,
      $transaction: async <T>(fn: (tx: ReturnType<typeof makeClient>) => Promise<T>) => {
        state.txCalls += 1
        // Serialize transactions on the mock just like pg_advisory_xact_lock does in Postgres
        let release!: () => void
        const prev = state.lockChain
        state.lockChain = new Promise<void>((resolve) => {
          release = resolve
        })
        await prev
        try {
          // Yield a microtask so concurrent callers race before the first update commits
          await Promise.resolve()
          return await fn(makeClient(true))
        } finally {
          release()
        }
      },
    },
  }
})

import { ACCOUNT_SUSPENDED, ApiError, requireAuth } from './helpers'

const req = () => new NextRequest('http://localhost/api/trips')

describe('requireAuth orphaned Google user repair', () => {
  let infoSpy: ReturnType<typeof vi.spyOn>
  let errorSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    state.authUser = null
    state.users = []
    state.authUsersIds = new Set()
    state.txCalls = 0
    state.userUpdates = 0
    state.noteUpdates = []
    state.docUpdates = []
    state.journalUpdates = []
    state.memberUpdates = []
    state.rawQueries = []
    state.rawExecs = []
    state.lockChain = Promise.resolve()
    infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('repairs an orphaned Google user row inside a transaction and updates non-FK user_id columns', async () => {
    state.users.push({ id: 'old-user-id', email: 'Alice@Example.com', suspendedAt: null })
    state.authUser = {
      id: 'new-auth-id',
      email: 'alice@example.com',
      email_confirmed_at: '2026-01-01T00:00:00Z',
      app_metadata: { provider: 'google' },
    }
    // Simulate a case-insensitive email unique violation on create
    vi.spyOn(
      (await import('@/lib/prisma')).prisma.user,
      'create'
    ).mockRejectedValueOnce(Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }))

    const res = await requireAuth(req())

    expect(res).toEqual({ userId: 'new-auth-id' })
    expect(state.txCalls).toBe(1)
    expect(state.userUpdates).toBe(1)
    expect(state.users).toEqual([{ id: 'new-auth-id', email: 'Alice@Example.com', suspendedAt: null }])
    expect(state.rawQueries).toHaveLength(1)
    expect(state.rawQueries[0].strings.join('?')).toContain('FROM auth.users WHERE id::text = ?')
    expect(state.rawQueries[0].values).toEqual(['old-user-id'])
    expect(state.noteUpdates).toEqual([{ where: { userId: 'old-user-id' }, data: { userId: 'new-auth-id' } }])
    expect(state.docUpdates).toEqual([{ where: { userId: 'old-user-id' }, data: { userId: 'new-auth-id' } }])
    expect(state.journalUpdates).toEqual([{ where: { userId: 'old-user-id' }, data: { userId: 'new-auth-id' } }])
    expect(state.memberUpdates).toEqual([{ where: { invitedById: 'old-user-id' }, data: { invitedById: 'new-auth-id' } }])

    const serializedLogs = JSON.stringify(infoSpy.mock.calls)
    expect(serializedLogs).toContain('old-user-id')
    expect(serializedLogs).toContain('new-auth-id')
    expect(serializedLogs.toLowerCase()).not.toContain('alice@example.com')
  })

  it('refuses repair for email/password accounts and keeps 409', async () => {
    state.users.push({ id: 'old-user-id', email: 'alice@example.com', suspendedAt: null })
    state.authUser = {
      id: 'new-auth-id',
      email: 'alice@example.com',
      email_confirmed_at: '2026-01-01T00:00:00Z',
      app_metadata: { provider: 'email' },
    }

    await expect(requireAuth(req())).rejects.toMatchObject({
      statusCode: 409,
      message: 'This email is already used by another account. Please contact support.',
    })
    expect(state.txCalls).toBe(0)
    expect(state.userUpdates).toBe(0)
    expect(state.users[0].id).toBe('old-user-id')

    const serializedLogs = JSON.stringify(errorSpy.mock.calls)
    expect(serializedLogs).toContain('old-user-id')
    expect(serializedLogs).toContain('new-auth-id')
    expect(serializedLogs.toLowerCase()).not.toContain('alice@example.com')
  })

  it('refuses repair when email is unconfirmed', async () => {
    state.users.push({ id: 'old-user-id', email: 'alice@example.com', suspendedAt: null })
    state.authUser = {
      id: 'new-auth-id',
      email: 'alice@example.com',
      email_confirmed_at: null,
      app_metadata: { provider: 'google' },
    }

    await expect(requireAuth(req())).rejects.toMatchObject({
      statusCode: 409,
      message: 'This email is already used by another account. Please contact support.',
    })
    expect(state.txCalls).toBe(0)
    expect(state.userUpdates).toBe(0)
    expect(state.users[0].id).toBe('old-user-id')

    const serializedLogs = JSON.stringify(errorSpy.mock.calls)
    expect(serializedLogs).toContain('old-user-id')
    expect(serializedLogs).toContain('new-auth-id')
    expect(serializedLogs.toLowerCase()).not.toContain('alice@example.com')
  })

  it('refuses repair when the old ID still exists in auth.users', async () => {
    state.users.push({ id: 'old-user-id', email: 'alice@example.com', suspendedAt: null })
    state.authUsersIds.add('old-user-id')
    state.authUser = {
      id: 'new-auth-id',
      email: 'alice@example.com',
      email_confirmed_at: '2026-01-01T00:00:00Z',
      app_metadata: { provider: 'google' },
    }

    await expect(requireAuth(req())).rejects.toMatchObject({
      statusCode: 409,
      message: 'This email is already used by another account. Please contact support.',
    })
    expect(state.txCalls).toBe(1)
    expect(state.userUpdates).toBe(0)
    expect(state.users[0].id).toBe('old-user-id')

    const serializedLogs = JSON.stringify(errorSpy.mock.calls)
    expect(serializedLogs).toContain('old-user-id')
    expect(serializedLogs).toContain('new-auth-id')
    expect(serializedLogs.toLowerCase()).not.toContain('alice@example.com')
  })

  it('keeps a suspended account suspended after repairing its ID', async () => {
    state.users.push({
      id: 'old-user-id',
      email: 'alice@example.com',
      suspendedAt: new Date('2026-02-01T00:00:00Z'),
    })
    state.authUser = {
      id: 'new-auth-id',
      email: 'alice@example.com',
      email_confirmed_at: '2026-01-01T00:00:00Z',
      app_metadata: { provider: 'google' },
    }

    let caught: unknown
    try {
      await requireAuth(req())
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(ApiError)
    expect(caught).toMatchObject({
      statusCode: 403,
      message: 'This account is suspended.',
      headers: { 'X-Error-Code': ACCOUNT_SUSPENDED },
    })
    expect(state.users[0].id).toBe('new-auth-id')
  })

  it('handles parallel requests safely and repairs the row exactly once', async () => {
    state.users.push({ id: 'old-user-id', email: 'alice@example.com', suspendedAt: null })
    state.authUser = {
      id: 'new-auth-id',
      email: 'alice@example.com',
      email_confirmed_at: '2026-01-01T00:00:00Z',
      app_metadata: { provider: 'google' },
    }

    const results = await Promise.all(Array.from({ length: 6 }, () => requireAuth(req())))

    expect(results).toEqual(Array(6).fill({ userId: 'new-auth-id' }))
    expect(state.userUpdates).toBe(1)
    expect(state.users).toEqual([{ id: 'new-auth-id', email: 'alice@example.com', suspendedAt: null }])
    expect(errorSpy).not.toHaveBeenCalled()
  })
})
