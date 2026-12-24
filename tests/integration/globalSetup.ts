// Runs once before the integration suite: rebuild the local test database
// from prisma/migrations (the same `migrate deploy` path production uses).
// Never touches the URLs in .env.local; resolveTestDatabaseUrl refuses any
// non-local database or one whose name doesn't end in "_test".

import { execFileSync } from 'node:child_process'
import { resolveTestDatabaseUrl } from './safety'

function prisma(args: string[], url: string, input?: string) {
  execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['prisma', ...args], {
    input,
    stdio: ['pipe', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
    // Override both datasource URLs so nothing can fall through to the real DB
    env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
  })
}

export default function setup() {
  const url = resolveTestDatabaseUrl()
  // Start from an empty schema so every run applies all migrations from scratch
  prisma(['db', 'execute', '--stdin', '--url', url], url, 'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;')
  prisma(['migrate', 'deploy'], url)
}
