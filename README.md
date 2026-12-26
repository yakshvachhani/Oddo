# Tripweave

Formerly GlobeTrotter, started for the Odoo x LDCE hackathon in August 2026.

A travel planner for multi-city trips: build a day-by-day itinerary, track the budget and split costs, keep bookings and packing lists, and plan together with other people.

## Features

- **Trips and itinerary** – day-by-day plans, activity catalogue or your own entries, a map view, calendar and timeline, `.ics` export
- **Budget** – planned and paid costs by category, shared expenses and "who owes whom"
- **Organising** – bookings (with import from pasted confirmation text), document links with expiry warnings, packing list, notes, journal, trip photos
- **AI planner** – uses Google Gemini when a key is set, and a built-in rule-based generator otherwise
- **Together** – invite editors and viewers with a link; open pages update when someone else saves
- **Sharing and offline** – public read-only link, print or save as PDF, and an opt-in offline copy of a trip
- **Discover** – cities, activities, saved destinations, community reviews
- **Admin panel** – users, suspension, moderation, cities and activities, system status, audit log

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Prisma 6 on Supabase Postgres, Supabase Auth, Storage and Realtime, SWR, Zod, Vitest.

## Getting started

You need Node.js 24 (the version we test with) and a Supabase project.

```bash
git clone https://github.com/yakshvachhani/Oddo.git
cd Oddo
npm install
cp .env.example .env.local    # then fill in your values
npm run db:generate
npm run db:migrate:deploy     # creates the tables; read the warning below first
npm run dev                   # http://localhost:3000
```

> **Database safety:** `db:migrate:deploy` changes the database named in `.env.local`. Never run `prisma db push`, `migrate dev` or a reset against a shared or live database. `npm run db:seed` **deletes all trips and cities** and therefore only runs against a database on your own computer.

### Environment variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (anon) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Signs and deletes trip photos, sends live-update messages |
| `DATABASE_URL` | Pooled connection used by the app |
| `DIRECT_URL` | Direct or session connection used for migrations |
| `NEXT_PUBLIC_APP_URL` | Public address of the app |
| `GEMINI_API_KEY` | Optional. Enables the live AI planner |
| `NEXT_PUBLIC_ENABLE_APPLE_LOGIN` | Optional. `true` shows the Apple sign-in button; off by default. Read at build time |

Never commit `.env.local`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Develop, build, run |
| `npm run type-check` / `lint` | Static checks |
| `npm test` | Unit tests |
| `npm run db:test:start`, `test:integration`, `db:test:stop` | Integration tests on a throwaway local Postgres (needs `initdb`, `pg_ctl`, `psql` on `PATH`, or `PG_BIN`) |
| `npm run db:migrate` | Create a new migration (local database only) |
| `npm run db:migrate:status` | Show pending migrations |

## The first admin

Sign in once, then run this against your database with your own email:

```sql
UPDATE users SET is_admin = true WHERE email = 'you@example.com';
```

## Deploying

[`render.yaml`](render.yaml) describes a Render **Web Service** (not a Static Site). Deploys are manual, and Render never runs migrations.

1. In Render choose **New + → Blueprint**, pick this repository and fill in the variables above.
2. Apply any pending migration from your own computer **before** deploying code that needs it.
3. In Supabase → Authentication → URL Configuration, set the Site URL to your Render address and add `<address>/auth/callback` as a redirect URL.
4. Set `NEXT_PUBLIC_APP_URL` to that address and deploy again (it is built into the app).
5. In Supabase Realtime settings, turn off "Allow public access".

Google sign-in works only if that provider is enabled in your Supabase project. The Apple button is hidden unless `NEXT_PUBLIC_ENABLE_APPLE_LOGIN=true`, and needs the Apple provider too.

## Documentation

- [User guide](docs/USER_GUIDE.md)
- [Architecture and data model](docs/ARCHITECTURE.md)
- [Project report](docs/PROJECT_REPORT.md)
- [Realtime co-editing design](docs/design-realtime-coediting.md)
- [Contributing](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md)

## Credits

- **Team** (names as in the Git history): yaksh vachhni, Deep Vaghasiya, dhanvi-glitch, Dhruv
- **Maps:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors; place search uses Nominatim
- **Photos:** [Unsplash](https://unsplash.com)
- **Icons:** [Lucide](https://lucide.dev)

## License

[MIT](LICENSE)
