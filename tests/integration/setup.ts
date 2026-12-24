// Per-file setup: stub only the Supabase session lookup. Everything above it
// (requireAuth, requireTripOwnership, route handlers, Prisma) runs for real.

import { vi, afterAll } from 'vitest'
import { assertSafeTestDatabaseUrl } from './safety'
import { getSession, fakeBucket, ownsPath, isAdminEnabled } from './session'

assertSafeTestDatabaseUrl(process.env.DATABASE_URL ?? '')

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: async () => ({
    auth: {
      getUser: async () => {
        const session = getSession()
        return session
          ? {
              data: {
                user: {
                  id: session.id,
                  email: session.email,
                  email_confirmed_at: session.emailVerified === false ? null : '2026-01-01T00:00:00Z',
                  user_metadata: {},
                },
              },
              error: null,
            }
          : { data: { user: null }, error: { message: 'Auth session missing!' } }
      },
    },
    storage: {
      from: (bucket: string) => {
        if (bucket !== 'trip-photos') throw new Error(`unexpected bucket ${bucket}`)
        const denied = { message: 'new row violates row-level security policy' }
        return {
          upload: async (path: string, body: ArrayBuffer, opts: { contentType: string }) => {
            if (!ownsPath(path)) return { data: null, error: denied }
            fakeBucket.set(path, { contentType: opts.contentType, bytes: body.byteLength })
            return { data: { path }, error: null }
          },
          createSignedUrls: async (paths: string[], expiresIn: number) => ({
            data: paths.map((path) =>
              ownsPath(path) && fakeBucket.has(path)
                ? { path, signedUrl: `https://storage.test/sign/trip-photos/${path}?ttl=${expiresIn}`, error: null }
                : { path, signedUrl: null, error: 'Object not found' }
            ),
            error: null,
          }),
          remove: async (paths: string[]) => {
            if (!paths.every(ownsPath)) return { data: null, error: denied }
            paths.forEach((p) => fakeBucket.delete(p))
            return { data: paths.map((name) => ({ name })), error: null }
          },
        }
      },
    },
  }),
}))

// Service-role client (server-only): sees every object, like the real one. null = key not configured.
vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: () =>
    isAdminEnabled()
      ? {
          storage: {
            from: () => ({
              createSignedUrls: async (paths: string[], expiresIn: number) => ({
                data: paths.map((path) =>
                  fakeBucket.has(path)
                    ? { path, signedUrl: `https://storage.test/sign/trip-photos/${path}?ttl=${expiresIn}&admin=1`, error: null }
                    : { path, signedUrl: null, error: 'Object not found' }
                ),
                error: null,
              }),
              remove: async (paths: string[]) => {
                paths.forEach((p) => fakeBucket.delete(p))
                return { data: paths.map((name) => ({ name })), error: null }
              },
            }),
          },
        }
      : null,
}))

afterAll(async () => {
  const { prisma } = await import('@/lib/prisma')
  await prisma.$disconnect()
})
