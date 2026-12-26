# GlobeTrotter – Personalized Travel Planning

GlobeTrotter is a modern, responsive travel-planning platform built to make multi-city trip planning simple and organized. It helps users discover destinations, create and manage itineraries, track budgets, save destinations, and share trips with others.

## ✨ Key Features

1. **Traveler Dashboard (`/`)**
   - Overview of trips and upcoming travel plans
   - Saved destinations and budget information
   - Quick actions and recommended destinations

2. **My Trips (`/my-trips`)**
   - View trips in Grid or List mode
   - Filter trips by status
   - Search trips quickly
   - View, clone, share, or delete itineraries

3. **Create Trip (`/trips/create`)**
   - Create a new trip with destination, dates, budget, and currency
   - Validated trip details for a smoother planning experience

4. **Itinerary (`/trips/:id`)**
   - Day-by-day travel timeline
   - Multi-city trip organization
   - Accommodation and transportation details
   - Print-friendly itinerary view

5. **Explore Destinations (`/explore`)**
   - Discover cities and destinations
   - Search and filter destinations
   - View useful travel and cost information
   - Start planning directly from a destination

6. **Saved Destinations (`/saved`)**
   - Save favorite destinations
   - Manage a personal travel bucket list
   - Quickly use saved destinations while planning trips

7. **Public Trip Sharing (`/share/:token`)**
   - Share itineraries using public links
   - Allow others to view shared travel plans
   - Clone shared itineraries for further planning

8. **Profile & Preferences (`/profile`)**
   - Manage profile information
   - Select preferred currency and language
   - Update travel preferences

9. **Authentication**
   - Login and signup
   - Forgot-password flow
   - Demo login for quick project evaluation

---

## 🛠️ Tech Stack

- **Framework:** Next.js 14+ (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **API Integration:** Centralized API client
- **Version Control:** Git & GitHub

### API Response Structure

The frontend is designed to work with a consistent API response format:

```json
{
  "success": true,
  "data": {},
  "message": "..."
}
```

Error responses follow:

```json
{
  "success": false,
  "error": {
    "code": "...",
    "message": "..."
  }
}
```

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/dhanvi-glitch/Oddo.git
cd Oddo
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start the Development Server

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

### 4. Create a Production Build

```bash
npm run build
npm run start
```

---

## 🔐 Environment Variables

If the project uses backend/API configuration, create a `.env.local` file and add the required environment variables provided by the project team.

Example:

```env
NEXT_PUBLIC_API_URL=your_backend_api_url
```

Do not commit secret keys or private credentials to GitHub.

---

## 🔗 Repository

**GitHub:** https://github.com/dhanvi-glitch/Oddo

---

## 👥 Project Structure

The project is designed to keep the frontend modular and API integration centralized, making it easier for different team members to work on frontend and backend components without unnecessary conflicts.

---

## 📌 Notes

- Keep frontend and backend configuration separate.
- Pull the latest changes before starting new work.
- Use feature branches for development.
- Test the application locally before pushing changes.
- Avoid committing `.env.local`, secrets, or generated build files.

---

## 🗄️ Database & Migrations

Schema changes go through Prisma migrations (`prisma/migrations/`). Do **not** use `db push` against Supabase.

```bash
npm run db:migrate          # create + apply a new migration; refuses unless DATABASE_URL and DIRECT_URL are localhost
npm run db:migrate:deploy   # apply pending migrations; the only command for Supabase, and only after approval
npm run db:migrate:status   # compare the database with prisma/migrations
npm run db:seed             # DELETES all trips and cities, then adds sample ones; refuses unless both URLs are localhost
```

`1_lock_down_client_roles` revokes the Supabase `anon` / `authenticated` grants and enables RLS on every table. The app reads and writes only through Prisma (`postgres`, which bypasses RLS), never through the Supabase Data API. New tables need RLS enabled in their migration too.

`3_rate_limits` adds the per-user counters behind `/api/ai/assistant` (10 / 10 min) and photo uploads (20 / hour). Limits are in `src/lib/rateLimit.ts`; exceeding one returns `429` with `Retry-After`. Applied to Supabase.

`4_trip_member_access` turns trip members into real collaborators (status, linked user, hashed invite token). Applied to Supabase. Existing list-only members become `PENDING` with no access until the owner sends an invite link and they accept it.

`5_missing_indexes` adds seven indexes on foreign keys that had none (trips.user_id, itinerary_items.day_id, budget_items.trip_id, trip_shares.trip_id, expense_splits.budget_item_id, place_reviews.user_id, travel_notes(trip_id, user_id)). Applied to Supabase. It only adds indexes (no data changes, no table rewrite).

`6_realtime_trip_channels` adds `updated_at` to `itinerary_days` and `bookings` (for edit-conflict checks) and, when the Supabase `realtime` schema exists, a private `private.can_join_trip_channel` function and two policies on `realtime.messages` so only trip members can listen to a trip's live-update channel. Applied to Supabase. Note: turn off "Allow public access" in the Supabase dashboard's Realtime settings to reject non-private channels. See `docs/design-realtime-coediting.md`.

### Trip roles & invites

All `/api/trips/[tripId]/*` routes, trip photos and `/api/ai/assistant` (when given a `tripId`) go through one helper, `requireTripAccess(request, tripId, 'view' | 'edit' | 'owner')` in `src/lib/auth/tripAccess.ts`.

| Role | Can |
|---|---|
| Owner | everything: delete the trip, manage members and roles, public share link |
| Editor | view and change trip content (itinerary, budget, expenses, bookings, packing, journal, photos, AI planner) |
| Viewer | read only (booking confirmation codes are hidden); may keep their own notes and documents |

Non-members, pending invitees and removed members get `404`; members below the required level get `403`. Notes and documents stay private to their author.

Invites need no email service: the owner gets a one-time copyable link (`/invite/<token>`, valid 14 days, only its SHA-256 hash is stored). It is accepted by a logged-in account whose **verified** email matches the invite. Removing someone or leaving ends access immediately but keeps their expense splits, journal entries and photos, and their name on past expenses.

Trip photos stay in the private `trip-photos` bucket. After the access check, the server signs (and, for the uploader or owner, deletes) with the server-only `SUPABASE_SERVICE_ROLE_KEY` (never `NEXT_PUBLIC_`). Without that key, members only get previews of their own photos.

---

## 🧪 Running Tests

```bash
npm test                    # unit tests (Vitest)
npm run test:watch

npm run db:test:start       # one-time per session: local throwaway Postgres on :54329
npm run test:integration    # route handlers against that database
npm run db:test:stop
```

Integration tests rebuild `oddo_test` from `prisma/migrations` on every run, stub only the Supabase session lookup, and refuse to run against any database that isn't on localhost with a name ending in `_test`. They need the Postgres binaries (`initdb`, `pg_ctl`, `psql`) on `PATH`, or `PG_BIN` set. Set `GEMINI_API_KEY` to also run the live AI-planner check.

---

## ☁️ Supabase Storage

`trip-photos` is a **private** bucket (5 MB, JPEG/PNG/WebP/HEIC). The database stores only each photo's storage path; `GET /api/photos` checks trip ownership and returns short-lived signed URLs. Objects live under `<userId>/<tripId|general>/...`.

## Admin dashboard (`/admin`)

Overview, Users, Trips, Reviews, Cities & activities, System and Audit log. Admins get an **Admin** button in the navbar.

- **Access:** every admin page and every `/api/admin/*` route checks `users.is_admin` in the database on each request. Others get a 404 on pages and 401/403 from the API; the button is only a shortcut.
- **Suspending:** `requireAuth` refuses a suspended user (403) on their next request in every API route. Their trips are kept, co-travellers keep access, and their public share links stop until they are restored. Migration `7_master_admin` adds the same check to the Realtime and `trip-photos` policies.
- **Safeguards:** admins can't suspend or demote themselves, and the last admin can't be removed or delete their own account. There is no user deletion and no "log in as user".
- **Audit log:** each action and its entry are saved in one transaction (`src/lib/admin/actions.ts`). New admin actions must go through `runAdminAction`.
- **Privacy:** the Trips page only ever selects title, owner, dates, status and member count.
- **Deploying:** apply migration `7_master_admin` *before* deploying this code; the code reads the new columns.

To create the first admin, sign in once so your row exists, then run this in the Supabase SQL editor (or `psql` against the database you use), with your own email:

```sql
UPDATE users SET is_admin = true WHERE email = 'you@example.com' RETURNING id, email, is_admin;
-- to revoke:
UPDATE users SET is_admin = false WHERE email = 'you@example.com';
```

---

## ☁️ Deploy on Render

GlobeTrotter uses Next.js 16 App Router with API routes, server rendering, and middleware/proxy — it **must** be deployed as a **Node Web Service**, **not** a Static Site.

> **Why you might see `Publish directory default does not exist!`:** Render shows this error when the repository is created as a **Static Site** (which expects a static folder like `out/` or `dist/`). Render does not let you convert a Static Site into a Web Service in place — **delete the Static Site** and recreate it as a **Web Service** using the steps below (or deploy via the root `render.yaml` Blueprint).

### Option A — Deploy with `render.yaml` (Blueprint)

1. Push `render.yaml` to `main`.
2. In Render Dashboard, click **New + → Blueprint**.
3. Select the repository (`yakshvachhani/Oddo`) and branch `main`.
4. Fill in the prompted environment variables (listed below) and click **Apply**.

### Option B — Manual Web Service Setup

1. If you previously created a Static Site for this repo, open it → **Settings → Delete Static Site**.
2. Click **New + → Web Service** and connect `yakshvachhani/Oddo` (branch: `main`).
3. Configure:
   - **Language / Runtime:** `Node`
   - **Root Directory:** *(leave blank — repo root)*
   - **Region:** `Frankfurt` (closest to our Supabase project in Ireland; it can't be changed later)
   - **Build Command:** `npm ci --include=dev && npx prisma generate && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/login` *(optional)*
   - **Instance Type:** `Free` *(or your preferred plan)*
   - **Auto-Deploy:** `Off` (we deploy by hand)
4. Add Environment Variables under **Environment** (paste real values from Supabase; never commit `.env` / `.env.local`):
   - `NODE_VERSION` — `24.17.0`, the version we test with
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project URL (`https://<ref>.supabase.co`)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon / publishable key
   - `SUPABASE_SERVICE_ROLE_KEY` — server-only key (used for private `trip-photos` signing/deletes)
   - `DATABASE_URL` — Supabase transaction pooler (port `6543`, `?pgbouncer=true&connection_limit=1`)
   - `DIRECT_URL` — Supabase session pooler / direct connection (port `5432`, used for Prisma migrations)
   - `NEXT_PUBLIC_APP_URL` — set to your Render HTTPS URL (e.g. `https://<service>.onrender.com`) after the first deploy, then **Manual Deploy** so client links pick it up
   - `GEMINI_API_KEY` *(optional)* — enables `/api/ai/assistant`
5. Click **Create Web Service**.

### Post-Deploy Checklist

1. **Database migrations:** Render never runs them. If `npm run db:migrate:status` shows a pending migration, get the project owner's approval first, then run `npm run db:migrate:deploy` from your own computer. Never use `db push`, `migrate dev`, a reset or `db:seed` on Supabase.
2. **Supabase Auth URLs:** Go to **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to `https://<service>.onrender.com`
   - Add **Redirect URLs**: `https://<service>.onrender.com/auth/callback` (and `https://<service>.onrender.com/**` if needed for password reset flows)
3. **Deploys are manual:** pushing to `main` does not update the site. In the Render Dashboard choose **Manual Deploy → Deploy latest commit**.
4. **Redeploy** once `NEXT_PUBLIC_APP_URL` is set to the final Render URL (since `NEXT_PUBLIC_*` variables are baked in at build time).
