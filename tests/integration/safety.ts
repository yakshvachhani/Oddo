// Guard: integration tests write and truncate data. Refuse to run against
// anything except a local database whose name ends in "_test".

export const DEFAULT_TEST_DATABASE_URL = 'postgresql://postgres@localhost:54329/oddo_test'

export function resolveTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL || DEFAULT_TEST_DATABASE_URL
  assertSafeTestDatabaseUrl(url)
  return url
}

export function assertSafeTestDatabaseUrl(url: string): void {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error(`Refusing to run integration tests: TEST_DATABASE_URL is not a valid URL.`)
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, '')
  const dbName = parsed.pathname.replace(/^\//, '')
  if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
    throw new Error(`Refusing to run integration tests against non-local host "${host}".`)
  }
  if (!dbName.endsWith('_test')) {
    throw new Error(`Refusing to run integration tests: database "${dbName}" must end in "_test".`)
  }
}
