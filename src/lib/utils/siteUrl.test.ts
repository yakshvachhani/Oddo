import { describe, it, expect, vi, afterEach } from 'vitest'
import { siteUrl } from './siteUrl'
import { buildShareUrl } from './share'

afterEach(() => vi.unstubAllEnvs())

describe('siteUrl', () => {
  it('uses only the configured address in production, without its path or slash', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://tripweave.example.test/app/')
    expect(siteUrl('/dashboard')).toBe('https://tripweave.example.test/dashboard')
    expect(buildShareUrl('AbCdEfGhIjKlMnOp')).toBe('https://tripweave.example.test/share/AbCdEfGhIjKlMnOp')
  })

  it('stays relative in development', () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://tripweave.example.test')
    expect(siteUrl('/dashboard')).toBe('/dashboard')
  })
})
