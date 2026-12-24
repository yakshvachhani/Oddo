#!/usr/bin/env node
// ============================================================
// Throwaway local Postgres for integration tests.
//   node scripts/test-db.mjs start   # init (first run) + start + create DB
//   node scripts/test-db.mjs stop
//   node scripts/test-db.mjs status
// Uses initdb/pg_ctl/psql from PATH, or from $PG_BIN.
// The cluster lives in .testdb/ (gitignored), listens on localhost only,
// and is completely separate from the Supabase database.
// ============================================================

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const DIR = join(ROOT, '.testdb')
const DATA = join(DIR, 'data')
const LOG = join(DIR, 'postgres.log')
const PORT = process.env.TEST_DB_PORT || '54329'
const DB = 'oddo_test'

const bin = (name) => (process.env.PG_BIN ? join(process.env.PG_BIN, name) : name)

function run(cmd, args, { allowFail = false, quiet = false, detached = false } = {}) {
  // detached: give the child no inherited stdio. On Windows the server started by
  // `pg_ctl start` inherits pipes and would keep spawnSync waiting forever.
  const stdio = detached ? 'ignore' : quiet ? 'pipe' : 'inherit'
  const res = spawnSync(bin(cmd), args, { encoding: 'utf8', stdio })
  if (res.error) {
    console.error(`Could not run ${cmd}: ${res.error.message}. Put the Postgres bin dir on PATH or set PG_BIN.`)
    process.exit(1)
  }
  if (res.status !== 0 && !allowFail) process.exit(res.status ?? 1)
  return res
}

const psql = (sql) =>
  run('psql', ['-h', 'localhost', '-p', PORT, '-U', 'postgres', '-d', 'postgres', '-tAc', sql], { quiet: true })

const isRunning = () => run('pg_ctl', ['-D', DATA, 'status'], { allowFail: true, quiet: true }).status === 0

const command = process.argv[2]

if (command === 'start') {
  if (!existsSync(join(DATA, 'PG_VERSION'))) {
    mkdirSync(DIR, { recursive: true })
    run('initdb', ['-D', DATA, '-U', 'postgres', '--auth=trust', '-E', 'UTF8', '--no-locale'])
  }
  if (!isRunning()) {
    run('pg_ctl', ['-D', DATA, '-l', LOG, '-w', '-o', `-p ${PORT} -c listen_addresses=localhost`, 'start'], {
      detached: true,
    })
  }
  if (psql(`SELECT 1 FROM pg_database WHERE datname = '${DB}'`).stdout.trim() !== '1') {
    psql(`CREATE DATABASE ${DB}`)
  }
  console.log(`Test database ready: postgresql://postgres@localhost:${PORT}/${DB}`)
} else if (command === 'stop') {
  if (isRunning()) run('pg_ctl', ['-D', DATA, '-w', 'stop'])
  else console.log('Test database is not running.')
} else if (command === 'status') {
  console.log(isRunning() ? `running on port ${PORT}` : 'stopped')
} else {
  console.error('Usage: node scripts/test-db.mjs <start|stop|status>')
  process.exit(1)
}
