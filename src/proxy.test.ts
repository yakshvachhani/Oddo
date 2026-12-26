// Redirects made by the proxy, with Render's internal address as the request address.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'

let user: { id: string } | null = null
vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }),
}))

import { proxy } from './proxy'

const SITE = 'https://tripweave.example.test'
const go = async (path: string) =>
  (await proxy(new NextRequest(`http://localhost:10000${path}`, { headers: { 'x-forwarded-host': 'evil.example' } }))).headers.get('location')

beforeEach(() => {
  user = null
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('NEXT_PUBLIC_APP_URL', SITE)
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://supabase.example.test')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon')
})
afterEach(() => vi.unstubAllEnvs())

describe('proxy redirects', () => {
  it('signed out: to the public login page, keeping the page and its query', async () => {
    expect(await go('/trips/1?tab=packing')).toBe(`${SITE}/login?redirectTo=%2Ftrips%2F1%3Ftab%3Dpacking`)
  })

  it('signed in on /login or /signup: to the next page, or the dashboard', async () => {
    user = { id: 'u' }
    expect(await go('/login')).toBe(`${SITE}/dashboard`)
    expect(await go('/signup')).toBe(`${SITE}/dashboard`)
    expect(await go('/login?redirectTo=%2Finvite%2Ftok')).toBe(`${SITE}/invite/tok`)
    expect(await go('/login?redirectTo=https%3A%2F%2Fevil.example')).toBe(`${SITE}/dashboard`)
  })

  it('in local development uses the request address', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    expect(await go('/dashboard')).toBe('http://localhost:10000/login?redirectTo=%2Fdashboard')
  })
})

describe('proxy: hostile redirectTo on /login', () => {
  it.each(['//evil.example', '/\\evil.example', '/%2F%2Fevil.example', '/%5Cevil.example', 'https://evil.example'])(
    'goes to the dashboard for %j',
    async (next) => {
      user = { id: 'u' }
      expect(await go(`/login?redirectTo=${encodeURIComponent(next)}`)).toBe(`${SITE}/dashboard`)
    }
  )
})
