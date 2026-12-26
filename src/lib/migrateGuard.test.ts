import { describe, it, expect } from 'vitest'
// @ts-expect-error plain .mjs script, no types
import { isLocalDatabaseUrl, findNonLocalUrls } from '../../scripts/db-migrate-dev.mjs'

describe('db:migrate and db:seed local-only guard', () => {
  it('accepts localhost URLs', () => {
    expect(isLocalDatabaseUrl('postgresql://postgres@localhost:5432/app')).toBe(true)
    expect(isLocalDatabaseUrl('postgresql://u:p@127.0.0.1:5432/app')).toBe(true)
    expect(isLocalDatabaseUrl('postgresql://u:p@[::1]:5432/app')).toBe(true)
  })
  it('rejects Supabase, lookalike hosts, junk and empty values', () => {
    expect(isLocalDatabaseUrl('postgresql://u:p@db.abc.supabase.co:5432/postgres')).toBe(false)
    expect(isLocalDatabaseUrl('postgresql://u:p@aws-0-eu.pooler.supabase.com:6543/postgres')).toBe(false)
    expect(isLocalDatabaseUrl('postgresql://u:p@localhost.evil.com:5432/x')).toBe(false)
    expect(isLocalDatabaseUrl('not a url')).toBe(false)
    expect(isLocalDatabaseUrl('')).toBe(false)
  })
  it('flags every variable that is unset or remote', () => {
    const local = 'postgresql://postgres@localhost:5432/app'
    const remote = 'postgresql://u:p@db.abc.supabase.co:5432/postgres'
    expect(findNonLocalUrls({ DATABASE_URL: local, DIRECT_URL: local })).toEqual([])
    expect(findNonLocalUrls({ DATABASE_URL: local, DIRECT_URL: remote })).toEqual(['DIRECT_URL'])
    expect(findNonLocalUrls({ DATABASE_URL: local })).toEqual(['DIRECT_URL'])
    expect(findNonLocalUrls({})).toEqual(['DATABASE_URL', 'DIRECT_URL'])
  })
})
