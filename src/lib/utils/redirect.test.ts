import { describe, it, expect } from 'vitest'
import { safeRedirectPath } from './redirect'

describe('safeRedirectPath', () => {
  it.each(['/dashboard', '/invite/abc_-123', '/trips/1?tab=packing', '/trips?q=%2F%2Fx&r=a//b#top', '/trips/caf%C3%A9'])(
    'keeps %j',
    (path) => expect(safeRedirectPath(path)).toBe(path)
  )

  it.each([
    null, '', 'dashboard', 'https://evil.example', 'javascript:alert(1)', ' /dashboard',
    '//evil.example', '/\\evil.example', '\\\\evil.example', '/\t/evil.example', '/\n/evil.example',
    // encoded and double-encoded
    '%2F%2Fevil.example', '/%2F%2Fevil.example', '/%2Fevil.example', '/%5Cevil.example', '/%255Cevil.example',
    '/%252F%252Fevil.example', '/%09/evil.example', '/%0d%0aLocation:x', '/%00',
    // would collapse to "//evil.example"
    '/.//evil.example', '/..//evil.example', '/%2e%2e/%2Fevil.example', '/trips/..', '/a//b',
    // broken encoding
    '/%', '/%zz',
  ])('refuses %j', (path) => expect(safeRedirectPath(path)).toBe('/dashboard'))
})
