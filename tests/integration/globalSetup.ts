// Runs once before the integration suite: sync the Prisma schema into the
// local test database. Never touches the URLs in .env.local.

import { execFileSync } from 'node:child_process'
import { resolveTestDatabaseUrl } from './safety'

export default function setup() {
  const url = resolveTestDatabaseUrl()
  execFileSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['prisma', 'db', 'push', '--skip-generate', '--accept-data-loss'],
    {
      stdio: 'pipe',
      shell: process.platform === 'win32',
      // Override both datasource URLs so nothing can fall through to the real DB
      env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    }
  )
}
