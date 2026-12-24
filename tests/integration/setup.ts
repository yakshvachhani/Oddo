// Per-file setup: stub only the Supabase session lookup. Everything above it
// (requireAuth, requireTripOwnership, route handlers, Prisma) runs for real.

import { vi, afterAll } from 'vitest'
import { assertSafeTestDatabaseUrl } from './safety'
import { getSession } from './session'

assertSafeTestDatabaseUrl(process.env.DATABASE_URL ?? '')

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: async () => ({
    auth: {
      getUser: async () => {
        const session = getSession()
        return session
          ? { data: { user: { id: session.id, email: session.email, user_metadata: {} } }, error: null }
          : { data: { user: null }, error: { message: 'Auth session missing!' } }
      },
    },
    storage: {
      from: () => ({
        upload: async () => ({ error: { message: 'storage disabled in tests' } }),
        getPublicUrl: () => ({ data: { publicUrl: '' } }),
      }),
    },
  }),
}))

afterAll(async () => {
  const { prisma } = await import('@/lib/prisma')
  await prisma.$disconnect()
})
