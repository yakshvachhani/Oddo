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
npm run db:seed             # seed cities & activities
```

`1_lock_down_client_roles` revokes the Supabase `anon` / `authenticated` grants and enables RLS on every table. The app reads and writes only through Prisma (`postgres`, which bypasses RLS), never through the Supabase Data API. New tables need RLS enabled in their migration too.

`3_rate_limits` adds the per-user counters behind `/api/ai/assistant` (10 / 10 min) and photo uploads (20 / hour). Limits are in `src/lib/rateLimit.ts`; exceeding one returns `429` with `Retry-After`. It is **not yet applied to Supabase**; until `db:migrate:deploy` runs there, those two routes will fail.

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
