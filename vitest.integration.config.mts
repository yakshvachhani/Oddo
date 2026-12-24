import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { resolveTestDatabaseUrl } from './tests/integration/safety'

// Integration tests run route handlers against a throwaway local Postgres
// (see scripts/test-db.mjs). The guard throws for any non-local / non-_test URL.
const testDatabaseUrl = resolveTestDatabaseUrl()

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    globalSetup: ['tests/integration/globalSetup.ts'],
    setupFiles: ['tests/integration/setup.ts'],
    env: { DATABASE_URL: testDatabaseUrl, DIRECT_URL: testDatabaseUrl },
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
})
