// ============================================================
// `npm run db:migrate` wrapper: runs `prisma migrate dev` ONLY when every
// database URL it could touch points at localhost. `migrate dev` can reset
// data, so it must never run against Supabase. Remote databases only get
// `db:migrate:deploy`, and only after explicit approval.
// Invoked through dotenv-cli so .env.local is already in process.env.
// ============================================================

import { spawnSync } from 'node:child_process'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1'])

export function isLocalDatabaseUrl(url) {
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname.replace(/^\[|\]$/g, ''))
  } catch {
    return false
  }
}

export function findNonLocalUrls(env) {
  return ['DATABASE_URL', 'DIRECT_URL'].filter((k) => !env[k] || !isLocalDatabaseUrl(env[k]))
}

// Only run the guard + prisma when executed directly (so the check is testable)
if (process.argv[1]?.endsWith('db-migrate-dev.mjs')) {
  const bad = findNonLocalUrls(process.env)
  if (bad.length > 0) {
    console.error(
      `\nRefusing to run "prisma migrate dev": ${bad.join(' and ')} ` +
        `${bad.length > 1 ? 'are' : 'is'} unset or not on localhost.\n` +
        `  - Develop migrations against a local Postgres (see "npm run db:test:start").\n` +
        `  - Supabase only gets "npm run db:migrate:deploy", and only after approval.\n`
    )
    process.exit(1)
  }
  const res = spawnSync('npx', ['prisma', 'migrate', 'dev', ...process.argv.slice(2)], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  process.exit(res.status ?? 1)
}
