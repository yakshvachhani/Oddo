# Contributing

## Workflow

1. Pull the latest `main` and create a branch such as `feature/short-name`.
2. Set up the project as described in the [README](README.md#getting-started).
3. Make a focused change, with tests.
4. Before opening a pull request, run:

```bash
npm run type-check
npm run lint
npm test
npm run db:test:start
npm run test:integration
npm run db:test:stop
npm run build
```

Do not force-push shared branches.

## Rules that protect users

- **Trip routes** (`/api/trips/[tripId]/*`) call `requireTripAccess` with `view`, `edit` or `owner`. Other signed-in routes call `requireAuth`, which also blocks suspended accounts.
- **Admin routes** call `requireAdmin`; admin changes go through `runAdminAction`, so each one is written to the audit log.
- **Viewers never receive booking confirmation codes**, and offline copies never contain them.
- **Input** is validated with Zod (`src/lib/validation`).

## Database changes

- Change `prisma/schema.prisma` and create a new migration with `npm run db:migrate` (local database only).
- Never edit a migration that has already been applied.
- Every new table needs row level security enabled and no grants for `anon` or `authenticated`, in the same migration.
- Do not apply migrations to the shared Supabase project without the owner's approval. Never use `db push`, `migrate dev`, a reset or the seed there.

## Secrets and personal data

Do not commit keys, `.env` files, database dumps or real people's data. Use `@example.test` addresses in tests.

## Next.js

This project uses Next.js 16, which differs from older versions. Check the guides in `node_modules/next/dist/docs/` (see [AGENTS.md](AGENTS.md)).
