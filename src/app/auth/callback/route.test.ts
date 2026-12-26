import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'

const exchange = vi.fn()
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: async () => ({ auth: { exchangeCodeForSession: exchange } }),
}))

import { GET } from './route'

// The server's own address, which is what request.url shows behind a proxy such as Render
const go = async (query: string) =>
  (await GET(new NextRequest(`https://localhost:10000/auth/callback${query}`))).headers.get('location')

beforeEach(() => exchange.mockReset().mockResolvedValue({ error: null }))

describe('GET /auth/callback', () => {
  it('returns to the requested page without naming a host', async () => {
    expect(await go('?code=abc&next=%2Finvite%2Ftok')).toBe('/invite/tok')
    expect(await go('?code=abc')).toBe('/dashboard')
    expect(exchange).toHaveBeenCalledWith('abc')
  })

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', 'dashboard', ''])(
    'never leaves the site for next=%j',
    async (next) => {
      expect(await go(`?code=abc&next=${encodeURIComponent(next)}`)).toBe('/dashboard')
    }
  )

  it('says when sign-in was cancelled, and keeps the page to return to', async () => {
    expect(await go('?error=access_denied&next=%2Ftrips%2Fnew')).toBe('/login?error=auth_cancelled&redirectTo=%2Ftrips%2Fnew')
    expect(exchange).not.toHaveBeenCalled()
  })

  it.each([
    '?error=server_error&error_description=x',
    '?error=access_denied&error_code=otp_expired',
    '',
  ])('reports a failure for "%s"', async (query) => {
    expect(await go(query)).toBe('/login?error=auth_callback_failed')
  })

  it('reports a failure when the code cannot be exchanged', async () => {
    exchange.mockResolvedValue({ error: new Error('bad code') })
    expect(await go('?code=abc')).toBe('/login?error=auth_callback_failed')
  })
})

// Render: the server only knows itself as localhost:10000; the public address is configured
describe('GET /auth/callback behind Render', () => {
  const SITE = 'https://tripweave.example.test'
  const onRender = async (query: string, headers: Record<string, string> = {}) =>
    (await GET(new NextRequest(`http://localhost:10000/auth/callback${query}`, { headers }))).headers.get('location')

  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_APP_URL', `${SITE}/`)
  })
  afterEach(() => vi.unstubAllEnvs())

  it('success: goes to the public address', async () => {
    expect(await onRender('?code=abc')).toBe(`${SITE}/dashboard`)
    expect(await onRender('?code=abc&next=%2Ftrips%2F1%3Ftab%3Dpacking')).toBe(`${SITE}/trips/1?tab=packing`)
  })

  it('cancel: goes to the public login page', async () => {
    expect(await onRender('?error=access_denied&next=%2Ftrips')).toBe(`${SITE}/login?error=auth_cancelled&redirectTo=%2Ftrips`)
  })

  it('error: goes to the public login page', async () => {
    expect(await onRender('?error=server_error')).toBe(`${SITE}/login?error=auth_callback_failed`)
    exchange.mockResolvedValue({ error: new Error('bad code') })
    expect(await onRender('?code=abc')).toBe(`${SITE}/login?error=auth_callback_failed`)
  })

  it('ignores Host headers and outside "next" addresses', async () => {
    const hostile = { host: 'evil.example', 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'http' }
    expect(await onRender('?code=abc&next=%2F%2Fevil.example', hostile)).toBe(`${SITE}/dashboard`)
  })

  it.each([undefined, '', 'http://localhost:3000', 'not a url'])(
    'never names localhost when NEXT_PUBLIC_APP_URL is %j',
    async (value) => {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', value)
      expect(await onRender('?code=abc')).toBe('/dashboard')
    }
  )
})
