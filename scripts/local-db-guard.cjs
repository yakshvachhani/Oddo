// Shared by db-migrate-dev.mjs and prisma/seed.ts: both can destroy data, so
// they only run when every database URL points at this computer.
// CommonJS so that ts-node (which runs the seed) can load it.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1'])

function isLocalDatabaseUrl(url) {
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname.replace(/^\[|\]$/g, ''))
  } catch {
    return false
  }
}

function findNonLocalUrls(env) {
  return ['DATABASE_URL', 'DIRECT_URL'].filter((k) => !env[k] || !isLocalDatabaseUrl(env[k]))
}

module.exports = { isLocalDatabaseUrl, findNonLocalUrls }
