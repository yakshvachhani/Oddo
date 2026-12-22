# GlobeTrotter — Master Specification
### Version 1.0 | Hackathon Technical Contract
### Team: Dhanvi · Yaksh · Deep · Dhruv

> **This document is the single source of truth for the entire project.**
> No developer may deviate from the API contracts, type definitions, or module ownership rules defined here without a team-wide agreement.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Goals](#2-goals)
3. [Technology Stack](#3-technology-stack)
4. [System Architecture](#4-system-architecture)
5. [Folder Structure](#5-folder-structure)
6. [Database Schema](#6-database-schema)
7. [Prisma Models](#7-prisma-models)
8. [Database Relationships](#8-database-relationships)
9. [User Authentication Architecture](#9-user-authentication-architecture)
10. [Authorization Rules](#10-authorization-rules)
11. [API Architecture](#11-api-architecture)
12. [Exact API Endpoint List](#12-exact-api-endpoint-list)
13. [Request / Response Contracts](#13-request--response-contracts)
14. [TypeScript Shared Types](#14-typescript-shared-types)
15. [Status Enums](#15-status-enums)
16. [Business Rules](#16-business-rules)
17. [Trip Validation](#17-trip-validation)
18. [Date Validation](#18-date-validation)
19. [Itinerary Rules](#19-itinerary-rules)
20. [City / Activity Data Model](#20-city--activity-data-model)
21. [Budget Calculation Rules](#21-budget-calculation-rules)
22. [Calendar / Timeline Data Structure](#22-calendar--timeline-data-structure)
23. [Public Sharing Architecture](#23-public-sharing-architecture)
24. [User Profile Architecture](#24-user-profile-architecture)
25. [Dynamic Data Strategy](#25-dynamic-data-strategy)
26. [Loading / Error / Empty States](#26-loading--error--empty-states)
27. [Input Validation](#27-input-validation)
28. [Security Rules](#28-security-rules)
29. [Environment Variable Strategy](#29-environment-variable-strategy)
30. [.env.example Requirements](#30-envexample-requirements)
31. [Git / GitHub Workflow](#31-git--github-workflow)
32. [Branch Naming Convention](#32-branch-naming-convention)
33. [Module Ownership](#33-module-ownership)
34. [Integration Rules](#34-integration-rules)
35. [Testing Strategy](#35-testing-strategy)
36. [Definition of Done](#36-definition-of-done)
37. [Hackathon Prioritization](#37-hackathon-prioritization)
38. [Development Order](#38-development-order)
39. [Dependency Order](#39-dependency-order)
40. [Integration Checkpoints](#40-integration-checkpoints)
41. [Four-Person Work Division](#41-four-person-work-division)
42. [Antigravity AI Prompts](#42-antigravity-ai-prompts)

---

## 1. Project Overview

**GlobeTrotter** is a full-stack, personalized travel planning web application built on Next.js 14 (App Router), TypeScript, Tailwind CSS, Supabase (auth + storage), PostgreSQL, and Prisma ORM.

Users can discover cities and activities, build day-by-day itineraries, track trip budgets, visualize timelines, and share public itinerary links — all within a clean, responsive interface.

The application is developed by a four-person team during an 8-hour Odoo Hackathon. The architecture is deliberately modular so that each developer can work in their own file tree without merge conflicts.

---

## 2. Goals

| # | Goal | Priority |
|---|------|----------|
| G1 | Working end-to-end user journey: sign up → create trip → build itinerary → view/share | P0 (must) |
| G2 | Real database-driven data — no hardcoded static JSON | P0 (must) |
| G3 | Parallel, conflict-free development across 4 developers | P0 (must) |
| G4 | City & activity discovery with search | P0 (must) |
| G5 | Budget tracking with cost breakdown | P1 (should) |
| G6 | Calendar / timeline view | P1 (should) |
| G7 | Public shareable itinerary link | P1 (should) |
| G8 | User profile & settings | P1 (should) |
| G9 | Admin / analytics dashboard | P2 (optional) |
| G10 | Mobile-responsive design | P1 (should) |

---

## 3. Technology Stack

| Layer | Technology | Version / Notes |
|-------|-----------|-----------------|
| Framework | Next.js (App Router) | 14.x |
| Language | TypeScript | 5.x strict mode |
| Styling | Tailwind CSS | 3.x |
| Database | PostgreSQL | via Supabase |
| ORM | Prisma | 5.x |
| Auth | Supabase Auth | email/password + OAuth |
| Storage | Supabase Storage | trip cover images |
| API Layer | Next.js Route Handlers | `/app/api/**` |
| State | React Context + SWR | no Redux |
| Form Validation | Zod | shared server+client |
| Icons | Lucide React | |
| Date handling | date-fns | |
| Package manager | npm | |
| Deployment | Vercel | |

---

## 4. System Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Browser (Client)                  │
│  Next.js App Router Pages + React Components         │
│  SWR data fetching → /api/* Route Handlers           │
└──────────────────────────┬──────────────────────────┘
                           │ HTTP (fetch)
┌──────────────────────────▼──────────────────────────┐
│              Next.js Server (Vercel Edge)             │
│  Route Handlers (/app/api/**)                        │
│  Server Components (RSC) for initial HTML            │
│  Middleware → Supabase session validation            │
└────────────┬─────────────────────┬───────────────────┘
             │                     │
┌────────────▼──────┐   ┌──────────▼──────────────────┐
│  Prisma Client    │   │   Supabase JS Client         │
│  (DB queries)     │   │   (Auth tokens, Storage)     │
└────────────┬──────┘   └──────────┬───────────────────┘
             │                     │
┌────────────▼─────────────────────▼───────────────────┐
│            Supabase (PostgreSQL + Auth + Storage)     │
│  Tables: users, trips, itinerary_days,               │
│          itinerary_items, cities, activities,         │
│          trip_budgets, budget_items, trip_shares      │
└───────────────────────────────────────────────────────┘
```

### Key Architecture Decisions

1. **Prisma for all DB reads/writes** — never call Supabase PostgREST directly from frontend.
2. **Supabase Auth only** — session tokens validated in Next.js middleware.
3. **Route Handlers as the API layer** — all data goes through `/app/api/**`.
4. **Server Components** for initial page renders (SEO, speed).
5. **SWR** for client-side cache invalidation and optimistic UI.
6. **Zod schemas** defined once in `src/lib/validation/` and imported by both API and frontend.

---

## 5. Folder Structure

```
globetrotter/
├── prisma/
│   ├── schema.prisma              ← YAKSH owns
│   └── seed.ts                    ← YAKSH owns
│
├── public/
│   └── images/                    ← static assets
│
├── src/
│   ├── app/                       ← Next.js App Router
│   │   ├── (auth)/                ← auth route group
│   │   │   ├── login/page.tsx     ← DHANVI owns
│   │   │   └── signup/page.tsx    ← DHANVI owns
│   │   │
│   │   ├── (dashboard)/           ← protected route group
│   │   │   ├── layout.tsx         ← DHANVI owns
│   │   │   ├── dashboard/page.tsx ← DHANVI owns
│   │   │   ├── trips/
│   │   │   │   ├── page.tsx       ← DHANVI owns (My Trips list)
│   │   │   │   ├── new/page.tsx   ← DHANVI owns (Create Trip form)
│   │   │   │   └── [tripId]/
│   │   │   │       ├── page.tsx          ← DHRUV owns (Trip detail)
│   │   │   │       ├── itinerary/page.tsx ← DHRUV owns (Builder)
│   │   │   │       ├── budget/page.tsx   ← DHRUV owns
│   │   │   │       └── calendar/page.tsx ← DHRUV owns
│   │   │   │
│   │   │   ├── discover/
│   │   │   │   ├── page.tsx           ← DEEP owns (City Search)
│   │   │   │   └── [cityId]/page.tsx  ← DEEP owns (City Detail + Activities)
│   │   │   │
│   │   │   └── profile/page.tsx   ← DHANVI owns
│   │   │
│   │   ├── share/
│   │   │   └── [shareToken]/page.tsx ← DHRUV owns (Public itinerary view)
│   │   │
│   │   ├── admin/                 ← DHANVI owns (optional)
│   │   │   └── page.tsx
│   │   │
│   │   └── api/                   ← YAKSH owns ALL files here
│   │       ├── auth/
│   │       │   └── [...nextauth]/route.ts
│   │       ├── trips/
│   │       │   ├── route.ts           (GET list, POST create)
│   │       │   └── [tripId]/
│   │       │       ├── route.ts       (GET, PATCH, DELETE)
│   │       │       ├── itinerary/
│   │       │       │   ├── route.ts   (GET days)
│   │       │       │   └── days/
│   │       │       │       ├── route.ts         (POST day)
│   │       │       │       └── [dayId]/
│   │       │       │           ├── route.ts     (PATCH, DELETE day)
│   │       │       │           └── items/
│   │       │       │               ├── route.ts         (GET, POST item)
│   │       │       │               └── [itemId]/route.ts (PATCH, DELETE)
│   │       │       ├── budget/route.ts
│   │       │       └── share/route.ts
│   │       ├── cities/
│   │       │   ├── route.ts           (GET search/list)
│   │       │   └── [cityId]/
│   │       │       ├── route.ts       (GET city detail)
│   │       │       └── activities/route.ts (GET activities)
│   │       ├── activities/
│   │       │   └── route.ts           (GET search)
│   │       ├── users/
│   │       │   └── me/route.ts        (GET, PATCH profile)
│   │       └── admin/
│   │           └── analytics/route.ts (GET — optional)
│   │
│   ├── components/
│   │   ├── ui/                    ← DHANVI owns (shared primitives)
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Spinner.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   └── ErrorState.tsx
│   │   │
│   │   ├── auth/                  ← DHANVI owns
│   │   │   ├── LoginForm.tsx
│   │   │   └── SignupForm.tsx
│   │   │
│   │   ├── layout/                ← DHANVI owns
│   │   │   ├── Navbar.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── Footer.tsx
│   │   │
│   │   ├── trips/                 ← DHANVI owns
│   │   │   ├── TripCard.tsx
│   │   │   ├── TripList.tsx
│   │   │   └── CreateTripForm.tsx
│   │   │
│   │   ├── itinerary/             ← DHRUV owns
│   │   │   ├── ItineraryBuilder.tsx
│   │   │   ├── DayCard.tsx
│   │   │   ├── ItineraryItemCard.tsx
│   │   │   ├── AddItemModal.tsx
│   │   │   └── ItineraryView.tsx
│   │   │
│   │   ├── budget/                ← DHRUV owns
│   │   │   ├── BudgetSummary.tsx
│   │   │   ├── BudgetBreakdown.tsx
│   │   │   └── BudgetItemForm.tsx
│   │   │
│   │   ├── calendar/              ← DHRUV owns
│   │   │   ├── TripCalendar.tsx
│   │   │   └── TimelineView.tsx
│   │   │
│   │   ├── discover/              ← DEEP owns
│   │   │   ├── CitySearch.tsx
│   │   │   ├── CityCard.tsx
│   │   │   ├── CityDetail.tsx
│   │   │   ├── ActivitySearch.tsx
│   │   │   └── ActivityCard.tsx
│   │   │
│   │   └── profile/               ← DHANVI owns
│   │       └── ProfileForm.tsx
│   │
│   ├── lib/
│   │   ├── prisma.ts              ← YAKSH owns (singleton client)
│   │   ├── supabase/
│   │   │   ├── client.ts          ← YAKSH owns (browser client)
│   │   │   └── server.ts          ← YAKSH owns (server client)
│   │   ├── auth/
│   │   │   └── middleware.ts      ← YAKSH owns
│   │   ├── validation/            ← YAKSH owns (Zod schemas)
│   │   │   ├── trip.schema.ts
│   │   │   ├── itinerary.schema.ts
│   │   │   ├── city.schema.ts
│   │   │   ├── activity.schema.ts
│   │   │   ├── budget.schema.ts
│   │   │   └── user.schema.ts
│   │   └── utils/
│   │       ├── date.ts            ← YAKSH owns
│   │       ├── budget.ts          ← YAKSH owns
│   │       └── share.ts           ← YAKSH owns
│   │
│   ├── hooks/                     ← each person owns their own hooks
│   │   ├── useTrips.ts            ← DHANVI owns
│   │   ├── useItinerary.ts        ← DHRUV owns
│   │   ├── useBudget.ts           ← DHRUV owns
│   │   ├── useCities.ts           ← DEEP owns
│   │   ├── useActivities.ts       ← DEEP owns
│   │   └── useProfile.ts          ← DHANVI owns
│   │
│   └── types/
│       └── index.ts               ← YAKSH owns (ALL shared types live here)
│
├── middleware.ts                   ← YAKSH owns
├── .env.example                   ← DHANVI commits this
├── .env.local                     ← NEVER committed (in .gitignore)
├── next.config.ts                 ← DHANVI owns
├── tailwind.config.ts             ← DHANVI owns
├── tsconfig.json                  ← DHANVI owns
└── package.json                   ← DHANVI owns
```

---

## 6. Database Schema

### Table: `users` (managed by Supabase Auth + Prisma profile)

| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | matches Supabase Auth uid |
| email | TEXT UNIQUE | from auth |
| full_name | TEXT | |
| avatar_url | TEXT NULL | Supabase Storage URL |
| bio | TEXT NULL | |
| preferred_currency | TEXT | default 'USD' |
| is_admin | BOOLEAN | default false |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

### Table: `cities`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| name | TEXT | |
| country | TEXT | |
| country_code | CHAR(2) | ISO 3166-1 |
| description | TEXT NULL | |
| image_url | TEXT NULL | |
| latitude | DECIMAL(10,7) NULL | |
| longitude | DECIMAL(10,7) NULL | |
| timezone | TEXT NULL | e.g. "Asia/Kolkata" |
| created_at | TIMESTAMPTZ | |

### Table: `activities`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| city_id | UUID FK → cities | |
| name | TEXT | |
| description | TEXT NULL | |
| category | TEXT | enum: SIGHTSEEING, FOOD, ADVENTURE, CULTURE, SHOPPING, WELLNESS, TRANSPORT, OTHER |
| duration_minutes | INT NULL | estimated duration |
| estimated_cost | DECIMAL(10,2) NULL | per person |
| currency | TEXT | default 'USD' |
| image_url | TEXT NULL | |
| address | TEXT NULL | |
| rating | DECIMAL(3,2) NULL | 0.00–5.00 |
| created_at | TIMESTAMPTZ | |

### Table: `trips`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| user_id | UUID FK → users | owner |
| title | TEXT | |
| description | TEXT NULL | |
| cover_image_url | TEXT NULL | |
| status | TEXT | enum: DRAFT, PLANNED, ONGOING, COMPLETED, CANCELLED |
| start_date | DATE | |
| end_date | DATE | |
| total_budget | DECIMAL(10,2) NULL | user's set budget |
| currency | TEXT | default 'USD' |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

### Table: `itinerary_days`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| trip_id | UUID FK → trips | |
| city_id | UUID FK → cities NULL | which city on this day |
| day_number | INT | 1-indexed from trip start |
| date | DATE | computed from trip start_date + day_number |
| notes | TEXT NULL | |
| created_at | TIMESTAMPTZ | |

### Table: `itinerary_items`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| day_id | UUID FK → itinerary_days | |
| activity_id | UUID FK → activities NULL | nullable for custom items |
| title | TEXT | |
| description | TEXT NULL | |
| category | TEXT | same enum as activities |
| start_time | TIME NULL | |
| end_time | TIME NULL | |
| duration_minutes | INT NULL | |
| estimated_cost | DECIMAL(10,2) NULL | |
| currency | TEXT | default 'USD' |
| sort_order | INT | for drag-drop ordering |
| notes | TEXT NULL | |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

### Table: `budget_items`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| trip_id | UUID FK → trips | |
| itinerary_item_id | UUID FK → itinerary_items NULL | linked item or standalone |
| category | TEXT | ACCOMMODATION, TRANSPORT, FOOD, ACTIVITY, SHOPPING, OTHER |
| label | TEXT | |
| amount | DECIMAL(10,2) | |
| currency | TEXT | default 'USD' |
| is_paid | BOOLEAN | default false |
| paid_at | TIMESTAMPTZ NULL | |
| created_at | TIMESTAMPTZ | |

### Table: `trip_shares`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| trip_id | UUID FK → trips | |
| share_token | TEXT UNIQUE | random 16-char alphanumeric |
| is_active | BOOLEAN | default true |
| created_at | TIMESTAMPTZ | |
| expires_at | TIMESTAMPTZ NULL | NULL = no expiry |

---

## 7. Prisma Models

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

model User {
  id                String   @id @default(uuid())
  email             String   @unique
  fullName          String?  @map("full_name")
  avatarUrl         String?  @map("avatar_url")
  bio               String?
  preferredCurrency String   @default("USD") @map("preferred_currency")
  isAdmin           Boolean  @default(false) @map("is_admin")
  createdAt         DateTime @default(now()) @map("created_at")
  updatedAt         DateTime @updatedAt @map("updated_at")

  trips             Trip[]

  @@map("users")
}

model City {
  id          String   @id @default(uuid())
  name        String
  country     String
  countryCode String   @map("country_code")
  description String?
  imageUrl    String?  @map("image_url")
  latitude    Decimal? @db.Decimal(10, 7)
  longitude   Decimal? @db.Decimal(10, 7)
  timezone    String?
  createdAt   DateTime @default(now()) @map("created_at")

  activities     Activity[]
  itineraryDays  ItineraryDay[]

  @@map("cities")
}

model Activity {
  id                String   @id @default(uuid())
  cityId            String   @map("city_id")
  city              City     @relation(fields: [cityId], references: [id])
  name              String
  description       String?
  category          String   @default("OTHER")
  durationMinutes   Int?     @map("duration_minutes")
  estimatedCost     Decimal? @map("estimated_cost") @db.Decimal(10, 2)
  currency          String   @default("USD")
  imageUrl          String?  @map("image_url")
  address           String?
  rating            Decimal? @db.Decimal(3, 2)
  createdAt         DateTime @default(now()) @map("created_at")

  itineraryItems ItineraryItem[]

  @@map("activities")
}

model Trip {
  id             String   @id @default(uuid())
  userId         String   @map("user_id")
  user           User     @relation(fields: [userId], references: [id])
  title          String
  description    String?
  coverImageUrl  String?  @map("cover_image_url")
  status         String   @default("DRAFT")
  startDate      DateTime @map("start_date") @db.Date
  endDate        DateTime @map("end_date") @db.Date
  totalBudget    Decimal? @map("total_budget") @db.Decimal(10, 2)
  currency       String   @default("USD")
  createdAt      DateTime @default(now()) @map("created_at")
  updatedAt      DateTime @updatedAt @map("updated_at")

  itineraryDays ItineraryDay[]
  budgetItems   BudgetItem[]
  tripShares    TripShare[]

  @@map("trips")
}

model ItineraryDay {
  id         String   @id @default(uuid())
  tripId     String   @map("trip_id")
  trip       Trip     @relation(fields: [tripId], references: [id], onDelete: Cascade)
  cityId     String?  @map("city_id")
  city       City?    @relation(fields: [cityId], references: [id])
  dayNumber  Int      @map("day_number")
  date       DateTime @db.Date
  notes      String?
  createdAt  DateTime @default(now()) @map("created_at")

  items ItineraryItem[]

  @@unique([tripId, dayNumber])
  @@map("itinerary_days")
}

model ItineraryItem {
  id              String   @id @default(uuid())
  dayId           String   @map("day_id")
  day             ItineraryDay @relation(fields: [dayId], references: [id], onDelete: Cascade)
  activityId      String?  @map("activity_id")
  activity        Activity? @relation(fields: [activityId], references: [id])
  title           String
  description     String?
  category        String   @default("OTHER")
  startTime       String?  @map("start_time")  // stored as "HH:MM"
  endTime         String?  @map("end_time")
  durationMinutes Int?     @map("duration_minutes")
  estimatedCost   Decimal? @map("estimated_cost") @db.Decimal(10, 2)
  currency        String   @default("USD")
  sortOrder       Int      @default(0) @map("sort_order")
  notes           String?
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  budgetItem BudgetItem?

  @@map("itinerary_items")
}

model BudgetItem {
  id                String   @id @default(uuid())
  tripId            String   @map("trip_id")
  trip              Trip     @relation(fields: [tripId], references: [id], onDelete: Cascade)
  itineraryItemId   String?  @unique @map("itinerary_item_id")
  itineraryItem     ItineraryItem? @relation(fields: [itineraryItemId], references: [id])
  category          String
  label             String
  amount            Decimal  @db.Decimal(10, 2)
  currency          String   @default("USD")
  isPaid            Boolean  @default(false) @map("is_paid")
  paidAt            DateTime? @map("paid_at")
  createdAt         DateTime @default(now()) @map("created_at")

  @@map("budget_items")
}

model TripShare {
  id         String   @id @default(uuid())
  tripId     String   @map("trip_id")
  trip       Trip     @relation(fields: [tripId], references: [id], onDelete: Cascade)
  shareToken String   @unique @map("share_token")
  isActive   Boolean  @default(true) @map("is_active")
  createdAt  DateTime @default(now()) @map("created_at")
  expiresAt  DateTime? @map("expires_at")

  @@map("trip_shares")
}
```

---

## 8. Database Relationships

```
User (1) ──────────────── (many) Trip
Trip (1) ──────────────── (many) ItineraryDay
Trip (1) ──────────────── (many) BudgetItem
Trip (1) ──────────────── (many) TripShare
ItineraryDay (1) ──────── (many) ItineraryItem
ItineraryItem (1) ──────── (0..1) BudgetItem   [optional link]
City (1) ──────────────── (many) Activity
City (1) ──────────────── (many) ItineraryDay  [which city visited that day]
Activity (1) ──────────── (many) ItineraryItem [when an activity is added to itinerary]
```

**Cascade deletes:**
- `Trip` deleted → `ItineraryDay`, `BudgetItem`, `TripShare` deleted
- `ItineraryDay` deleted → `ItineraryItem` deleted

---

## 9. User Authentication Architecture

### Flow

1. **Sign Up**: User submits email + password → Supabase Auth creates user → Supabase trigger/webhook creates a matching `User` row in Prisma.
2. **Sign In**: Supabase Auth returns session (JWT access token + refresh token) stored in cookie.
3. **Session**: Next.js middleware reads the Supabase session cookie on every request to protected routes.
4. **API Auth**: Every Route Handler calls `getServerSession()` helper (see `src/lib/auth/middleware.ts`) which validates the Supabase JWT and returns the `userId`.
5. **Sign Out**: Supabase `signOut()` clears cookies and redirects to `/login`.

### Supabase DB Trigger (set up once by Yaksh)

```sql
-- Runs on Supabase after auth.users insert
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, created_at, updated_at)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name', NOW(), NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### Protected Routes

Next.js `middleware.ts` protects all routes under `/(dashboard)/**` and `/admin/**`. Unauthenticated requests are redirected to `/login`.

Public routes: `/login`, `/signup`, `/share/[shareToken]`

---

## 10. Authorization Rules

| Rule | Description |
|------|-------------|
| AUTH-01 | A user can only read/write their own trips |
| AUTH-02 | A user can only read/write itinerary days that belong to their own trips |
| AUTH-03 | A user can only read/write budget items that belong to their own trips |
| AUTH-04 | Anyone (including unauthenticated users) can read a trip via a valid, active `share_token` |
| AUTH-05 | Only the trip owner can create/revoke share tokens |
| AUTH-06 | Cities and activities are readable by all authenticated users |
| AUTH-07 | Cities and activities are writable only by admin users (for seeding) |
| AUTH-08 | The `/admin/**` route and `/api/admin/**` endpoints require `user.isAdmin === true` |
| AUTH-09 | All API routes (except `/api/share/**`) must return `401` for unauthenticated requests |
| AUTH-10 | Trip owner check: every PATCH/DELETE on a trip first verifies `trip.userId === session.userId` |

---

## 11. API Architecture

### Conventions

- All API routes live under `/app/api/`
- All responses follow the **standard envelope**:
  ```json
  { "data": <payload>, "error": null }       // success
  { "data": null, "error": "<message>" }     // failure
  ```
- HTTP status codes:
  - `200` OK
  - `201` Created
  - `400` Bad Request (validation error)
  - `401` Unauthorized
  - `403` Forbidden (authenticated but not owner)
  - `404` Not Found
  - `500` Server Error
- All timestamps returned as ISO 8601 strings
- All monetary amounts returned as strings (to preserve decimal precision) — clients parse with `parseFloat()`
- Pagination: cursor-based using `?cursor=<id>&limit=<n>` (default limit 20)

### Helper: `src/lib/auth/middleware.ts`

```typescript
// Exported by Yaksh — all Route Handlers must use this
export async function requireAuth(request: NextRequest): Promise<{ userId: string }>
// Throws ApiError(401) if not authenticated
```

---

## 12. Exact API Endpoint List

### Auth
| Method | Path | Description | Owner |
|--------|------|-------------|-------|
| POST | `/api/auth/callback` | Supabase OAuth callback | Yaksh |

### Users
| Method | Path | Description | Owner |
|--------|------|-------------|-------|
| GET | `/api/users/me` | Get current user profile | Yaksh |
| PATCH | `/api/users/me` | Update profile | Yaksh |

### Trips
| Method | Path | Description | Owner |
|--------|------|-------------|-------|
| GET | `/api/trips` | List user's trips (paginated, filterable by status) | Yaksh |
| POST | `/api/trips` | Create new trip | Yaksh |
| GET | `/api/trips/[tripId]` | Get trip detail | Yaksh |
| PATCH | `/api/trips/[tripId]` | Update trip | Yaksh |
| DELETE | `/api/trips/[tripId]` | Delete trip | Yaksh |

### Itinerary
| Method | Path | Description | Owner |
|--------|------|-------------|-------|
| GET | `/api/trips/[tripId]/itinerary` | Get all days + items for a trip | Yaksh |
| POST | `/api/trips/[tripId]/itinerary/days` | Add a day | Yaksh |
| PATCH | `/api/trips/[tripId]/itinerary/days/[dayId]` | Update day (city, notes) | Yaksh |
| DELETE | `/api/trips/[tripId]/itinerary/days/[dayId]` | Delete day | Yaksh |
| GET | `/api/trips/[tripId]/itinerary/days/[dayId]/items` | Get items for a day | Yaksh |
| POST | `/api/trips/[tripId]/itinerary/days/[dayId]/items` | Add item to day | Yaksh |
| PATCH | `/api/trips/[tripId]/itinerary/days/[dayId]/items/[itemId]` | Update item | Yaksh |
| DELETE | `/api/trips/[tripId]/itinerary/days/[dayId]/items/[itemId]` | Delete item | Yaksh |

### Budget
| Method | Path | Description | Owner |
|--------|------|-------------|-------|
| GET | `/api/trips/[tripId]/budget` | Get budget summary + items | Yaksh |
| POST | `/api/trips/[tripId]/budget` | Add standalone budget item | Yaksh |
| PATCH | `/api/trips/[tripId]/budget/[itemId]` | Update budget item | Yaksh |
| DELETE | `/api/trips/[tripId]/budget/[itemId]` | Delete budget item | Yaksh |

### Sharing
| Method | Path | Description | Owner |
|--------|------|-------------|-------|
| POST | `/api/trips/[tripId]/share` | Create or refresh share token | Yaksh |
| DELETE | `/api/trips/[tripId]/share` | Revoke share token | Yaksh |
| GET | `/api/share/[shareToken]` | Public read of shared trip | Yaksh |

### Cities
| Method | Path | Description | Owner |
|--------|------|-------------|-------|
| GET | `/api/cities` | Search/list cities (`?q=`, `?country=`, `?limit=`, `?cursor=`) | Yaksh |
| GET | `/api/cities/[cityId]` | Get city detail | Yaksh |
| GET | `/api/cities/[cityId]/activities` | Get activities for city (`?category=`, `?q=`) | Yaksh |

### Activities
| Method | Path | Description | Owner |
|--------|------|-------------|-------|
| GET | `/api/activities` | Search activities across cities (`?q=`, `?cityId=`, `?category=`) | Yaksh |

### Admin (Optional)
| Method | Path | Description | Owner |
|--------|------|-------------|-------|
| GET | `/api/admin/analytics` | User/trip/activity stats | Yaksh |

---

## 13. Request / Response Contracts

### POST `/api/trips` — Create Trip

**Request body:**
```json
{
  "title": "Tokyo Adventure",
  "description": "Two weeks in Japan",
  "startDate": "2025-03-01",
  "endDate": "2025-03-14",
  "totalBudget": 3000.00,
  "currency": "USD",
  "status": "DRAFT"
}
```

**Response `201`:**
```json
{
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "title": "Tokyo Adventure",
    "description": "Two weeks in Japan",
    "coverImageUrl": null,
    "status": "DRAFT",
    "startDate": "2025-03-01",
    "endDate": "2025-03-14",
    "totalBudget": "3000.00",
    "currency": "USD",
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
  },
  "error": null
}
```

---

### GET `/api/trips` — List Trips

**Query params:** `?status=PLANNED&limit=10&cursor=<uuid>`

**Response `200`:**
```json
{
  "data": {
    "trips": [ /* Trip[] */ ],
    "nextCursor": "uuid-or-null",
    "total": 12
  },
  "error": null
}
```

---

### GET `/api/trips/[tripId]/itinerary` — Full Itinerary

**Response `200`:**
```json
{
  "data": {
    "tripId": "uuid",
    "days": [
      {
        "id": "uuid",
        "dayNumber": 1,
        "date": "2025-03-01",
        "city": { "id": "uuid", "name": "Tokyo", "country": "Japan", "imageUrl": "..." },
        "notes": "Arrival day",
        "items": [
          {
            "id": "uuid",
            "title": "Senso-ji Temple",
            "category": "CULTURE",
            "startTime": "09:00",
            "endTime": "11:00",
            "durationMinutes": 120,
            "estimatedCost": "0.00",
            "currency": "USD",
            "sortOrder": 0,
            "notes": null,
            "activity": { "id": "uuid", "name": "Senso-ji Temple", "rating": "4.80" }
          }
        ]
      }
    ]
  },
  "error": null
}
```

---

### POST `/api/trips/[tripId]/itinerary/days/[dayId]/items` — Add Item

**Request body:**
```json
{
  "activityId": "uuid-or-null",
  "title": "Ramen Lunch",
  "description": "Best ramen in Shibuya",
  "category": "FOOD",
  "startTime": "13:00",
  "endTime": "14:00",
  "durationMinutes": 60,
  "estimatedCost": 15.00,
  "currency": "USD",
  "sortOrder": 1,
  "notes": "Cash only"
}
```

**Response `201`:** Returns the created `ItineraryItem`.

---

### GET `/api/trips/[tripId]/budget` — Budget Summary

**Response `200`:**
```json
{
  "data": {
    "tripId": "uuid",
    "currency": "USD",
    "totalBudget": "3000.00",
    "totalEstimated": "1850.50",
    "totalPaid": "600.00",
    "remaining": "1149.50",
    "byCategory": {
      "ACCOMMODATION": "800.00",
      "TRANSPORT": "400.00",
      "FOOD": "350.50",
      "ACTIVITY": "200.00",
      "SHOPPING": "100.00",
      "OTHER": "0.00"
    },
    "items": [ /* BudgetItem[] */ ]
  },
  "error": null
}
```

---

### GET `/api/cities` — City Search

**Query params:** `?q=tokyo&country=JP&limit=10&cursor=<uuid>`

**Response `200`:**
```json
{
  "data": {
    "cities": [
      {
        "id": "uuid",
        "name": "Tokyo",
        "country": "Japan",
        "countryCode": "JP",
        "description": "Capital of Japan...",
        "imageUrl": "https://...",
        "latitude": "35.6762",
        "longitude": "139.6503",
        "timezone": "Asia/Tokyo"
      }
    ],
    "nextCursor": null,
    "total": 1
  },
  "error": null
}
```

---

### GET `/api/cities/[cityId]/activities` — Activities for City

**Query params:** `?category=FOOD&q=ramen&limit=20`

**Response `200`:**
```json
{
  "data": {
    "activities": [
      {
        "id": "uuid",
        "cityId": "uuid",
        "name": "Ichiran Ramen",
        "description": "Famous solo ramen experience",
        "category": "FOOD",
        "durationMinutes": 60,
        "estimatedCost": "15.00",
        "currency": "USD",
        "imageUrl": "https://...",
        "address": "Shibuya, Tokyo",
        "rating": "4.70"
      }
    ],
    "nextCursor": null,
    "total": 1
  },
  "error": null
}
```

---

### GET `/api/share/[shareToken]` — Public Trip View (no auth required)

**Response `200`:**
```json
{
  "data": {
    "trip": {
      "id": "uuid",
      "title": "Tokyo Adventure",
      "description": "...",
      "coverImageUrl": "...",
      "startDate": "2025-03-01",
      "endDate": "2025-03-14",
      "currency": "USD",
      "owner": { "fullName": "Yaksh Patel", "avatarUrl": "..." }
    },
    "days": [ /* same structure as itinerary GET */ ],
    "shareToken": "abc123xyz456"
  },
  "error": null
}
```

**Response `404`:** Share token not found or inactive.

---

### GET `/api/users/me` — User Profile

**Response `200`:**
```json
{
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "Yaksh Patel",
    "avatarUrl": "https://...",
    "bio": "Travel enthusiast",
    "preferredCurrency": "USD",
    "isAdmin": false,
    "createdAt": "2025-01-01T00:00:00.000Z"
  },
  "error": null
}
```

---

## 14. TypeScript Shared Types

> **All types live in `src/types/index.ts` — owned exclusively by Yaksh.**
> Developers import from `@/types` — never define conflicting local types.

```typescript
// src/types/index.ts

// ─── Enums ───────────────────────────────────────────────────────────────────

export type TripStatus = 'DRAFT' | 'PLANNED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'

export type ActivityCategory =
  | 'SIGHTSEEING'
  | 'FOOD'
  | 'ADVENTURE'
  | 'CULTURE'
  | 'SHOPPING'
  | 'WELLNESS'
  | 'TRANSPORT'
  | 'OTHER'

export type BudgetCategory =
  | 'ACCOMMODATION'
  | 'TRANSPORT'
  | 'FOOD'
  | 'ACTIVITY'
  | 'SHOPPING'
  | 'OTHER'

// ─── API Envelope ─────────────────────────────────────────────────────────────

export type ApiResponse<T> = {
  data: T | null
  error: string | null
}

// ─── Entity Types (match API response shapes) ─────────────────────────────────

export type UserProfile = {
  id: string
  email: string
  fullName: string | null
  avatarUrl: string | null
  bio: string | null
  preferredCurrency: string
  isAdmin: boolean
  createdAt: string
}

export type City = {
  id: string
  name: string
  country: string
  countryCode: string
  description: string | null
  imageUrl: string | null
  latitude: string | null
  longitude: string | null
  timezone: string | null
}

export type Activity = {
  id: string
  cityId: string
  name: string
  description: string | null
  category: ActivityCategory
  durationMinutes: number | null
  estimatedCost: string | null
  currency: string
  imageUrl: string | null
  address: string | null
  rating: string | null
}

export type Trip = {
  id: string
  userId: string
  title: string
  description: string | null
  coverImageUrl: string | null
  status: TripStatus
  startDate: string       // "YYYY-MM-DD"
  endDate: string         // "YYYY-MM-DD"
  totalBudget: string | null
  currency: string
  createdAt: string
  updatedAt: string
}

export type ItineraryDay = {
  id: string
  tripId: string
  dayNumber: number
  date: string            // "YYYY-MM-DD"
  city: City | null
  notes: string | null
  items: ItineraryItem[]
}

export type ItineraryItem = {
  id: string
  dayId: string
  activityId: string | null
  activity: Pick<Activity, 'id' | 'name' | 'rating'> | null
  title: string
  description: string | null
  category: ActivityCategory
  startTime: string | null  // "HH:MM"
  endTime: string | null
  durationMinutes: number | null
  estimatedCost: string | null
  currency: string
  sortOrder: number
  notes: string | null
}

export type BudgetItem = {
  id: string
  tripId: string
  itineraryItemId: string | null
  category: BudgetCategory
  label: string
  amount: string
  currency: string
  isPaid: boolean
  paidAt: string | null
  createdAt: string
}

export type BudgetSummary = {
  tripId: string
  currency: string
  totalBudget: string | null
  totalEstimated: string
  totalPaid: string
  remaining: string
  byCategory: Record<BudgetCategory, string>
  items: BudgetItem[]
}

export type TripShare = {
  id: string
  tripId: string
  shareToken: string
  isActive: boolean
  createdAt: string
  expiresAt: string | null
}

export type PublicTripView = {
  trip: Trip & { owner: Pick<UserProfile, 'fullName' | 'avatarUrl'> }
  days: ItineraryDay[]
  shareToken: string
}

// ─── Request Types ────────────────────────────────────────────────────────────

export type CreateTripRequest = {
  title: string
  description?: string
  startDate: string
  endDate: string
  totalBudget?: number
  currency?: string
  status?: TripStatus
}

export type UpdateTripRequest = Partial<CreateTripRequest> & {
  coverImageUrl?: string
}

export type CreateItineraryItemRequest = {
  activityId?: string
  title: string
  description?: string
  category: ActivityCategory
  startTime?: string
  endTime?: string
  durationMinutes?: number
  estimatedCost?: number
  currency?: string
  sortOrder?: number
  notes?: string
}

export type UpdateProfileRequest = {
  fullName?: string
  bio?: string
  preferredCurrency?: string
  avatarUrl?: string
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export type PaginatedResponse<T> = {
  items: T[]
  nextCursor: string | null
  total: number
}
```

---

## 15. Status Enums

### Trip Status Flow

```
DRAFT → PLANNED → ONGOING → COMPLETED
                ↘ CANCELLED
```

| Status | Meaning | UI Color |
|--------|---------|----------|
| DRAFT | Being created, not finalized | Gray |
| PLANNED | Dates confirmed, ready | Blue |
| ONGOING | Start date passed, end not reached | Green |
| COMPLETED | End date passed | Purple |
| CANCELLED | Manually cancelled | Red |

**Auto-status rule:** A cron job (or computed on fetch) updates PLANNED → ONGOING → COMPLETED based on current date vs. trip dates. For the hackathon, compute it on fetch.

### Activity Category Icons

| Category | Lucide Icon |
|----------|-------------|
| SIGHTSEEING | `Landmark` |
| FOOD | `UtensilsCrossed` |
| ADVENTURE | `Mountain` |
| CULTURE | `Museum` |
| SHOPPING | `ShoppingBag` |
| WELLNESS | `Heart` |
| TRANSPORT | `Plane` |
| OTHER | `MapPin` |

---

## 16. Business Rules

| ID | Rule |
|----|------|
| BR-01 | A trip must have `startDate < endDate` |
| BR-02 | A trip must have at least 1 day to build an itinerary |
| BR-03 | `ItineraryDay` count = `(endDate - startDate) in days + 1` — auto-generated on trip create |
| BR-04 | `ItineraryDay.date` = `startDate + (dayNumber - 1) days` — computed, not user-entered |
| BR-05 | `ItineraryItem.startTime` must be before `endTime` if both provided |
| BR-06 | `BudgetItem.amount` must be > 0 |
| BR-07 | `Trip.totalBudget` is optional; if set, must be > 0 |
| BR-08 | Share tokens are alphanumeric, 16 chars, generated server-side |
| BR-09 | Only one active share token per trip at a time (revoke old before creating new) |
| BR-10 | Deleting a trip deletes all its itinerary days, items, budget items, and share tokens |
| BR-11 | Activities are global (seeded); users cannot create activities through normal UI |
| BR-12 | Cities are global (seeded); users cannot create cities through normal UI |
| BR-13 | `ItineraryItem.estimatedCost` automatically creates a linked `BudgetItem` of category ACTIVITY |
| BR-14 | Budget `remaining` = `totalBudget - totalEstimated` (not totalPaid) |
| BR-15 | Monetary amounts always stored and displayed in the trip's currency |

---

## 17. Trip Validation

Using Zod in `src/lib/validation/trip.schema.ts`:

```typescript
const createTripSchema = z.object({
  title: z.string().min(1, 'Title required').max(100, 'Max 100 chars'),
  description: z.string().max(500).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  totalBudget: z.number().positive().optional(),
  currency: z.enum(['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD']).default('USD'),
  status: z.enum(['DRAFT', 'PLANNED', 'ONGOING', 'COMPLETED', 'CANCELLED']).default('DRAFT'),
}).refine(data => new Date(data.endDate) > new Date(data.startDate), {
  message: 'End date must be after start date',
  path: ['endDate'],
})
```

---

## 18. Date Validation

| Rule | Validation |
|------|-----------|
| Date format | `YYYY-MM-DD` regex enforced on all date inputs |
| Future dates | Trip `startDate` should be today or future (warn, not block) |
| Range max | Trip duration max 365 days |
| Day number | `dayNumber` is 1-indexed; max is `durationDays` |
| Time format | `HH:MM` 24-hour format for `startTime`/`endTime` |
| Time order | `startTime < endTime` when both provided |
| Display format | Use `date-fns/format` with `"MMM dd, yyyy"` for user display |
| Timezone | Store all dates as UTC dates; display in trip city timezone if available |

---

## 19. Itinerary Rules

| Rule | Description |
|------|-------------|
| IT-01 | Days are auto-created when a trip is created (one per day from start to end) |
| IT-02 | Users cannot add/remove days; days are fixed by trip date range |
| IT-03 | Users can assign a city to each day |
| IT-04 | Users can add unlimited items per day |
| IT-05 | Items can be added from activity search (pre-fills fields) or custom (blank form) |
| IT-06 | Items within a day are sorted by `sortOrder` (drag-drop to reorder — updates `sortOrder` via PATCH) |
| IT-07 | Adding an item from an activity auto-populates: title, category, duration, estimated cost |
| IT-08 | `estimatedCost` on an ItineraryItem auto-creates a BudgetItem (category = ACTIVITY) |
| IT-09 | Deleting an ItineraryItem deletes its linked BudgetItem |
| IT-10 | If trip dates change, days are recalculated (delete orphaned, add new) — server-side |

---

## 20. City / Activity Data Model

### Seeding Strategy

Cities and activities are **seeded into the database** by Yaksh using `prisma/seed.ts`. The seed script populates a minimum of:

- **20 cities** across at least 10 countries
- **10 activities per city** (minimum 200 activities total)

### Seed Data Requirements

Each city must have: `name`, `country`, `countryCode`, `description`, `imageUrl`, `latitude`, `longitude`, `timezone`

Each activity must have: `cityId`, `name`, `category`, `durationMinutes`, `estimatedCost`, `currency`, `description`, `imageUrl`

### Search Strategy

- City search: `WHERE name ILIKE '%query%' OR country ILIKE '%query%'`
- Activity search: `WHERE (name ILIKE '%query%' OR description ILIKE '%query%') AND cityId = ?`
- Category filter: `WHERE category = ?`
- Sorting: cities by name, activities by rating DESC

### No External API Dependency

For the hackathon, **all city/activity data comes from the seeded database**. No calls to Google Places API, Foursquare, etc. This keeps the app fully functional offline and removes API key dependencies.

---

## 21. Budget Calculation Rules

### Calculation Engine (`src/lib/utils/budget.ts`)

```
totalEstimated = SUM(budget_items.amount) for all items of this trip
totalPaid      = SUM(budget_items.amount WHERE is_paid = true)
remaining      = totalBudget - totalEstimated  (null if totalBudget not set)

byCategory[cat] = SUM(budget_items.amount WHERE category = cat)
```

### Budget Item Creation Rules

| Trigger | Budget Item Created |
|---------|-------------------|
| ItineraryItem with estimatedCost added | Auto-create BudgetItem (category=ACTIVITY, linked to item) |
| ItineraryItem with estimatedCost deleted | Auto-delete linked BudgetItem |
| ItineraryItem estimatedCost updated | Update linked BudgetItem amount |
| User manually adds budget item | Standalone BudgetItem (no itineraryItemId) |

### Display Rules

- Amounts display with 2 decimal places
- Show currency symbol (`USD` → `$`, `EUR` → `€`, `INR` → `₹`, etc.)
- `remaining` shown in red if negative (over budget), green if positive
- Progress bar: `(totalEstimated / totalBudget) * 100%`, capped at 100%, red at >90%

### Currency Map

```typescript
const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', EUR: '€', GBP: '£', INR: '₹',
  JPY: '¥', AUD: 'A$', CAD: 'C$',
}
```

---

## 22. Calendar / Timeline Data Structure

### Calendar View

The calendar view shows a **month grid** with trip days highlighted. Clicking a day navigates to that day's itinerary.

```typescript
type CalendarDay = {
  date: string              // "YYYY-MM-DD"
  isInTrip: boolean
  dayNumber: number | null  // null if not in trip
  city: Pick<City, 'id' | 'name'> | null
  itemCount: number
  totalCost: string
}
```

### Timeline View

A vertical chronological list of all itinerary items across all days:

```typescript
type TimelineEntry = {
  date: string           // "YYYY-MM-DD"
  dayNumber: number
  city: City | null
  items: Array<ItineraryItem & {
    formattedTime: string  // "9:00 AM – 11:00 AM" or "All day"
  }>
}
```

### API: Calendar/Timeline data is derived client-side from the `GET /api/trips/[tripId]/itinerary` response. No separate calendar endpoint is needed.

---

## 23. Public Sharing Architecture

### Share Token Generation (`src/lib/utils/share.ts`)

```typescript
function generateShareToken(): string {
  // 16 random alphanumeric characters
  return crypto.randomBytes(12).toString('base64url').slice(0, 16)
}
```

### Share Flow

1. Trip owner clicks "Share" → POST `/api/trips/[tripId]/share`
2. Server creates `TripShare` record with generated token
3. Server returns shareable URL: `https://globetrotter.app/share/{shareToken}`
4. Owner can copy/share this URL
5. Anyone with the link hits `/share/[shareToken]` page (no auth required)
6. Page calls GET `/api/share/[shareToken]` → returns public trip view
7. Owner can revoke: DELETE `/api/trips/[tripId]/share` → sets `isActive = false`

### Public View Restrictions

The public view shows:
- ✅ Trip title, dates, description, cover image
- ✅ Owner name and avatar
- ✅ All itinerary days, cities, and items (title, time, category)
- ❌ Budget information (hidden)
- ❌ Private notes
- ❌ Edit controls

### `/share/[shareToken]/page.tsx` — No authentication middleware runs on this route.

---

## 24. User Profile Architecture

### Profile Data

- Stored in `users` table (Prisma), synced with Supabase Auth
- Avatar stored in Supabase Storage bucket: `avatars/{userId}/avatar.{ext}`
- Profile page URL: `/profile`

### Editable Fields

| Field | Input Type | Validation |
|-------|-----------|-----------|
| Full Name | text | max 100 chars |
| Bio | textarea | max 300 chars |
| Preferred Currency | select | enum values |
| Avatar | file upload | max 2MB, jpg/png/webp |

### Avatar Upload Flow

1. Client selects file → validate type/size
2. Upload to Supabase Storage via `supabaseClient.storage.from('avatars').upload()`
3. Get public URL → PATCH `/api/users/me` with `avatarUrl`
4. Display new avatar

### Profile Stats (displayed on profile page, computed from DB)

- Total trips created
- Countries visited (distinct countries from cities in completed trips)
- Total travel days

---

## 25. Dynamic Data Strategy

**Rule: Zero hardcoded data.** All data rendered in the UI must come from API calls.

| Data | Source | Refresh Strategy |
|------|--------|-----------------|
| User profile | `GET /api/users/me` | SWR, revalidate on profile page mount |
| Trip list | `GET /api/trips` | SWR with `useSWR('/api/trips')` |
| Trip detail | `GET /api/trips/[id]` | SWR keyed by tripId |
| Itinerary | `GET /api/trips/[id]/itinerary` | SWR, mutate after add/edit/delete |
| Budget | `GET /api/trips/[id]/budget` | SWR, mutate after any budget change |
| Cities | `GET /api/cities?q=...` | SWR with search query key |
| Activities | `GET /api/cities/[id]/activities` | SWR keyed by cityId |
| Public share | `GET /api/share/[token]` | Static at render time (no cache needed) |

### SWR Key Pattern

```typescript
// Good: dynamic keys based on ID and query
useSWR(`/api/trips/${tripId}/itinerary`)
useSWR(`/api/cities?q=${query}&limit=20`)

// After mutation — always call mutate() to revalidate
const { mutate } = useSWR(`/api/trips/${tripId}/budget`)
await fetch(`/api/trips/${tripId}/budget`, { method: 'POST', body: ... })
mutate() // triggers re-fetch
```

---

## 26. Loading / Error / Empty States

### Every data-fetching component must handle all three states.

### Components in `src/components/ui/`

```typescript
// Spinner.tsx — centered loading spinner
<Spinner size="md" />

// EmptyState.tsx — for empty lists
<EmptyState
  icon={<Plane />}
  title="No trips yet"
  description="Start planning your first adventure"
  action={<Button>Create Trip</Button>}
/>

// ErrorState.tsx — for fetch errors
<ErrorState
  title="Something went wrong"
  description={error.message}
  retry={mutate}
/>
```

### State Matrix

| Page/Component | Loading | Error | Empty |
|----------------|---------|-------|-------|
| Trip List | Skeleton cards (3) | ErrorState + retry | EmptyState "Create your first trip" |
| Itinerary Builder | Skeleton day rows | ErrorState | EmptyState per day "Add your first activity" |
| City Search | Spinner in search bar | "Search failed" toast | "No cities found for '{query}'" |
| Activity List | Skeleton cards | ErrorState | EmptyState "No activities in this category" |
| Budget | Spinner overlay | ErrorState | EmptyState "No expenses tracked yet" |
| Dashboard | Skeleton stats | ErrorState | EmptyState with CTA to create trip |
| Public Share | Full-page spinner | 404 page "This link is invalid or expired" | N/A |

### Toast Notifications

Use a simple toast system for transient feedback:
- Success: green, auto-dismiss 3s
- Error: red, auto-dismiss 5s
- Info: blue, auto-dismiss 3s

---

## 27. Input Validation

### Client-side (UX) + Server-side (security) — both required

### Zod schemas are shared between client and server:

```typescript
// Import the same schema on both sides
import { createTripSchema } from '@/lib/validation/trip.schema'

// Server: validate in Route Handler
const result = createTripSchema.safeParse(body)
if (!result.success) return Response.json({ data: null, error: result.error.message }, { status: 400 })

// Client: validate before submit
const result = createTripSchema.safeParse(formData)
if (!result.success) setErrors(result.error.flatten().fieldErrors)
```

### Field-Level Rules

| Field | Rule |
|-------|------|
| email | valid email format |
| password | min 8 chars |
| trip title | 1–100 chars, required |
| trip description | max 500 chars |
| budget | positive number, max 10,000,000 |
| item title | 1–200 chars, required |
| search query | min 1 char to trigger search, max 100 chars |
| share token | exactly 16 alphanumeric chars (server-generated, not user input) |

---

## 28. Security Rules

| Rule | Implementation |
|------|---------------|
| SEC-01 | All API routes validate session via `requireAuth()` before any DB query |
| SEC-02 | Trip ownership verified on every trip mutation (not just trip-level routes) |
| SEC-03 | No `userId` accepted from request body — always taken from validated session |
| SEC-04 | Prisma parameterized queries used — no raw SQL string interpolation |
| SEC-05 | CORS: Next.js default (same-origin only for API routes) |
| SEC-06 | Supabase RLS (Row Level Security) enabled as defense-in-depth |
| SEC-07 | File uploads validated: type (jpg/png/webp), size (max 2MB), extension check |
| SEC-08 | Admin routes check `user.isAdmin === true` after session validation |
| SEC-09 | Share token is random and opaque; trip ID is not exposed in the public URL |
| SEC-10 | Rate limiting on auth endpoints (Supabase handles this) |
| SEC-11 | All env vars starting with `NEXT_PUBLIC_` are safe for browser; others server-only |
| SEC-12 | `DIRECT_URL` (bypasses connection pooler) must NEVER be exposed to browser |

---

## 29. Environment Variable Strategy

### Server-only variables (never exposed to browser)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Prisma connection string (via Supabase connection pooler) |
| `DIRECT_URL` | Direct Prisma connection (for migrations) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase admin key (server only) |

### Public variables (safe for browser, prefixed `NEXT_PUBLIC_`)

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key |
| `NEXT_PUBLIC_APP_URL` | Full app URL for building share links |

### Usage Rule

- Access server-only vars: `process.env.DATABASE_URL` (in Route Handlers, server components only)
- Access public vars: `process.env.NEXT_PUBLIC_SUPABASE_URL` (anywhere)
- Never log env vars
- Never commit `.env.local`

---

## 30. .env.example Requirements

```bash
# .env.example — commit this to GitHub (NO real values)

# ── Supabase ──────────────────────────────────────────────────────────────────
# Get from: Supabase Dashboard > Project Settings > API
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# ── Database ──────────────────────────────────────────────────────────────────
# Get from: Supabase Dashboard > Project Settings > Database > Connection string
# Use "Transaction" mode URL for DATABASE_URL (pooled)
DATABASE_URL=postgresql://postgres.[project-ref]:[password]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true
# Use "Session" mode or direct URL for DIRECT_URL (for migrations)
DIRECT_URL=postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres

# ── App ───────────────────────────────────────────────────────────────────────
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 31. Git / GitHub Workflow

### Repository

- Owner: **Dhanvi** (creates and manages the repo)
- Visibility: Private during hackathon
- Default branch: `main` (protected — no direct pushes)
- Develop branch: `develop` (integration branch)

### Workflow

```
main (protected)
  └── develop (integration)
        ├── feature/yaksh/backend-setup
        ├── feature/yaksh/trip-api
        ├── feature/deep/city-search
        ├── feature/deep/activity-search
        ├── feature/dhruv/itinerary-builder
        ├── feature/dhruv/budget-ui
        ├── feature/dhruv/calendar-view
        └── feature/dhanvi/auth-ui
```

### PR Rules

1. All PRs target `develop`
2. PR title format: `[OWNER] Feature description` — e.g., `[Yaksh] Trip CRUD API`
3. At least 1 reviewer (preferably Dhanvi as integration lead)
4. No force pushes to `develop` or `main`
5. Squash merge preferred to keep history clean

### Commit Message Format

```
type(scope): short description

feat(trips): add POST /api/trips endpoint
fix(itinerary): correct day numbering off-by-one
chore(deps): add swr package
```

---

## 32. Branch Naming Convention

| Pattern | Owner | Example |
|---------|-------|---------|
| `feature/dhanvi/*` | Dhanvi | `feature/dhanvi/auth-ui` |
| `feature/yaksh/*` | Yaksh | `feature/yaksh/trip-api` |
| `feature/deep/*` | Deep | `feature/deep/city-search` |
| `feature/dhruv/*` | Dhruv | `feature/dhruv/itinerary-builder` |
| `fix/[name]/*` | Anyone | `fix/dhruv/budget-display` |
| `chore/*` | Dhanvi | `chore/setup-eslint` |
| `integration/*` | Dhanvi | `integration/checkpoint-1` |

---

## 33. Module Ownership

### 🔴 STRICT RULE: Never modify another developer's owned files without explicit agreement.

### Dhanvi — Team Leader + Integration Lead

**Owns (can freely modify):**
- `src/app/(auth)/**` — Login/Signup pages
- `src/app/(dashboard)/layout.tsx` — Dashboard layout
- `src/app/(dashboard)/dashboard/page.tsx` — Home dashboard
- `src/app/(dashboard)/trips/page.tsx` — My Trips list
- `src/app/(dashboard)/trips/new/page.tsx` — Create Trip
- `src/app/(dashboard)/profile/page.tsx` — User Profile
- `src/app/admin/**` — Admin pages (optional)
- `src/components/ui/**` — Shared UI primitives
- `src/components/auth/**` — Auth forms
- `src/components/layout/**` — Navbar, Sidebar, Footer
- `src/components/trips/**` — TripCard, TripList, CreateTripForm
- `src/components/profile/**` — ProfileForm
- `src/hooks/useTrips.ts`, `src/hooks/useProfile.ts`
- `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`, `package.json`
- `.env.example`, `README.md`

**Must NOT modify without team agreement:**
- `src/app/api/**` (owned by Yaksh)
- `src/types/index.ts` (owned by Yaksh)
- `prisma/schema.prisma` (owned by Yaksh)
- `src/components/itinerary/**` (owned by Dhruv)
- `src/components/discover/**` (owned by Deep)

---

### Yaksh — Technical Lead + Backend Architect

**Owns (can freely modify):**
- `src/app/api/**` — ALL API Route Handlers
- `prisma/schema.prisma` — Database schema
- `prisma/seed.ts` — Seed data
- `src/lib/**` — All library files (prisma client, supabase clients, validation schemas, utils)
- `src/types/index.ts` — Shared TypeScript types
- `middleware.ts` — Route protection

**Must NOT modify without team agreement:**
- Any page files in `src/app/(dashboard)/**` (owned by Dhanvi/Dhruv/Deep)
- Any component files outside `src/lib/**` and `src/app/api/**`

**Yaksh publishes first:**
- `src/types/index.ts` must be committed before other developers write components
- API endpoints must be committed with mock responses before UI developers start integration

---

### Deep — City/Activity Discovery Developer

**Owns (can freely modify):**
- `src/app/(dashboard)/discover/**` — Discover pages (City Search, City Detail)
- `src/components/discover/**` — CitySearch, CityCard, CityDetail, ActivitySearch, ActivityCard
- `src/hooks/useCities.ts`, `src/hooks/useActivities.ts`

**Must NOT modify without team agreement:**
- `src/app/api/**` (owned by Yaksh)
- `src/types/index.ts` (owned by Yaksh) — request changes via Yaksh
- `src/components/itinerary/**` (owned by Dhruv)

**Integration point:** Deep's `ActivityCard` exposes an `onAddToItinerary(activity: Activity)` prop. Dhruv's `AddItemModal` consumes this prop when opening from the discover page.

---

### Dhruv — Itinerary + UI/UX + QA Developer

**Owns (can freely modify):**
- `src/app/(dashboard)/trips/[tripId]/**` — Trip detail, Itinerary Builder, Budget, Calendar pages
- `src/app/share/**` — Public itinerary view
- `src/components/itinerary/**` — ItineraryBuilder, DayCard, ItineraryItemCard, AddItemModal, ItineraryView
- `src/components/budget/**` — BudgetSummary, BudgetBreakdown, BudgetItemForm
- `src/components/calendar/**` — TripCalendar, TimelineView
- `src/hooks/useItinerary.ts`, `src/hooks/useBudget.ts`

**Must NOT modify without team agreement:**
- `src/app/api/**` (owned by Yaksh)
- `src/types/index.ts` (owned by Yaksh)
- `src/components/discover/**` (owned by Deep)

---

## 34. Integration Rules

### Rule 1: Types First

Yaksh commits `src/types/index.ts` within the **first 30 minutes**. All other developers import from `@/types` immediately.

### Rule 2: Mock API Responses

For the first 2 hours, Yaksh provides mock Route Handlers that return hardcoded data matching the contracts in Section 13. This allows Deep, Dhruv, and Dhanvi to build UI immediately without waiting for full DB implementation.

Mock handler template:
```typescript
// src/app/api/trips/route.ts (mock phase)
export async function GET() {
  return Response.json({
    data: { trips: MOCK_TRIPS, nextCursor: null, total: 2 },
    error: null
  })
}
```

### Rule 3: Interface Boundaries

Each developer communicates with Yaksh's API via the agreed contracts in Section 13. No direct Prisma or Supabase calls from page/component files.

### Rule 4: Shared UI Components

Only Dhanvi creates components in `src/components/ui/`. Other developers use them via imports. If a new UI primitive is needed, request it from Dhanvi or submit a PR to `src/components/ui/`.

### Rule 5: No Circular Dependencies

```
src/types/ ← imported by everyone
src/lib/   ← imported by src/app/api/
src/hooks/ ← imported by src/app/(dashboard)/ pages
src/components/ ← imported by src/app/(dashboard)/ pages
```

### Rule 6: Environment Setup

Each developer copies `.env.example` → `.env.local` and fills in the Supabase credentials shared by Dhanvi (team's shared Supabase project).

---

## 35. Testing Strategy

### Given the 8-hour constraint, testing is pragmatic:

#### Tier 1: Manual Smoke Tests (all developers, continuous)

After each feature:
- [ ] Does the page load without errors?
- [ ] Does the API return correct shape?
- [ ] Does empty/loading/error state display?
- [ ] Does the action (create/update/delete) work end-to-end?

#### Tier 2: API Smoke Tests (Yaksh)

Use a REST client (Hoppscotch / Thunder Client) to test each endpoint:
- Correct status code
- Correct response envelope
- Auth rejection (401) for unauthenticated calls
- Ownership enforcement (403) for another user's trip

#### Tier 3: Integration Checkpoint Tests (Dhanvi)

At each integration checkpoint (see Section 40), Dhanvi runs full user flows:
1. Sign up → Dashboard shows empty state
2. Create trip → Trip appears in My Trips
3. Open itinerary → Days visible
4. Add activity from discover → Item appears in itinerary
5. View budget → Costs shown
6. Generate share link → Public view loads without auth

#### No automated test files required for the hackathon (time constraint). Add them post-hackathon.

---

## 36. Definition of Done

A feature is considered **Done** when:

- [ ] All specified API endpoints return correct responses
- [ ] UI renders data from the API (not hardcoded)
- [ ] Loading state is shown while fetching
- [ ] Error state handles API failures gracefully
- [ ] Empty state shown when no data
- [ ] Responsive on mobile (375px) and desktop (1280px)
- [ ] No TypeScript errors (`tsc --noEmit` passes)
- [ ] No console errors in browser
- [ ] PR merged to `develop` by Dhanvi
- [ ] Integration checkpoint test passes

---

## 37. Hackathon Prioritization

### P0 — Must Ship (Hours 0–5)

| Feature | Owner |
|---------|-------|
| Project setup, Supabase connection, Prisma schema | Yaksh + Dhanvi |
| Shared types published | Yaksh |
| Login / Signup with Supabase Auth | Dhanvi |
| Dashboard / Home page | Dhanvi |
| Trip CRUD API | Yaksh |
| Create Trip form | Dhanvi |
| My Trips list | Dhanvi |
| City & Activity database seed | Yaksh |
| City Search UI + API | Deep |
| Activity Search + Listing | Deep |
| Itinerary API (days + items) | Yaksh |
| Itinerary Builder UI | Dhruv |
| Itinerary View (read-only) | Dhruv |

### P1 — Should Ship (Hours 5–7)

| Feature | Owner |
|---------|-------|
| Budget API + UI | Yaksh + Dhruv |
| Calendar / Timeline view | Dhruv |
| Public share link | Yaksh + Dhruv |
| User Profile page | Dhanvi |
| Add activity from discover to itinerary | Deep + Dhruv integration |
| Mobile responsiveness pass | Dhruv |

### P2 — Ship if time allows (Hour 7–8)

| Feature | Owner |
|---------|-------|
| Admin / Analytics Dashboard | Dhanvi (optional) |
| Avatar upload | Dhanvi |
| Trip cover image upload | Dhanvi |
| Activity ratings display | Deep |
| Budget paid/unpaid toggle | Dhruv |
| Trip status auto-computation | Yaksh |

---

## 38. Development Order

### Hour 0–0.5: Foundation (Dhanvi + Yaksh together)

1. Dhanvi creates GitHub repo, pushes `.env.example`, `README.md`
2. Dhanvi initializes Next.js project: `npx create-next-app@latest globetrotter --typescript --tailwind --app`
3. Yaksh installs Prisma, Supabase JS client, SWR, Zod, date-fns, Lucide React
4. Yaksh writes `prisma/schema.prisma` and runs first migration
5. Yaksh creates Supabase DB trigger for user sync
6. **Yaksh commits `src/types/index.ts`** — EVERYONE STARTS HERE

### Hour 0.5–2: Parallel Track A + B

**Track A (Dhanvi):**
1. `src/lib/supabase/client.ts` and `server.ts`
2. `middleware.ts` route protection
3. Login / Signup pages and forms
4. Dashboard skeleton layout (Navbar, Sidebar)

**Track B (Yaksh):**
1. Trip CRUD API with mock data
2. Itinerary API with mock data
3. City/Activity API with mock data
4. Budget API with mock data
5. DB seed script with 20 cities + 200 activities

### Hour 0.5–2: Parallel Track C + D (using mock API)

**Track C (Deep):**
1. City search page and `useCities` hook
2. CityCard, CitySearch components
3. City detail page
4. Activity listing and `useActivities` hook

**Track D (Dhruv):**
1. Itinerary Builder page structure
2. DayCard component
3. ItineraryItemCard component
4. Basic AddItemModal (manual entry only)

### Hour 2–4: Connect to Real API

All developers replace mock calls with real API calls as Yaksh deploys each endpoint.

### Hour 4–6: Feature Completion

- Deep: Activity search + filters + "Add to Itinerary" integration
- Dhruv: Budget UI, Calendar/Timeline view, Public share view
- Dhanvi: My Trips, Create Trip form, Profile page
- Yaksh: Budget calculation, Share token, Profile API

### Hour 6–7: Integration + Polish

- Dhanvi runs all integration checkpoints
- Dhruv: mobile responsiveness pass
- Yaksh: fix any API bugs from integration
- Deep: polish city/activity UI

### Hour 7–8: Buffer + Demo Prep

- Fix critical bugs only
- Prepare demo data (create a sample trip with full itinerary)
- Dhanvi merges `develop` → `main`
- Deploy to Vercel

---

## 39. Dependency Order

```
Yaksh: schema.prisma
  ↓
Yaksh: src/types/index.ts
  ↓  ↓  ↓
  ↓  ↓  Deep: useCities, CitySearch
  ↓  Dhruv: useItinerary, ItineraryBuilder (skeleton)
  Dhanvi: LoginForm, Dashboard (skeleton)
  ↓
Yaksh: Mock API responses (all endpoints)
  ↓  ↓  ↓
  ↓  ↓  Deep: Connect CitySearch to /api/cities
  ↓  Dhruv: Connect ItineraryBuilder to /api/trips/[id]/itinerary
  Dhanvi: Connect TripList to /api/trips
  ↓
Yaksh: Real DB implementation (replaces mocks)
  ↓
Yaksh: Seed data committed
  ↓
Deep: Activity cards populated with real data
  ↓
Integration Checkpoint 1 (Dhanvi validates)
  ↓
Dhruv: Budget UI connects to /api/trips/[id]/budget
Deep: "Add to Itinerary" from Activity card
  ↓
Integration Checkpoint 2 (Dhanvi validates)
  ↓
Dhruv: Public share page connects to /api/share/[token]
  ↓
Integration Checkpoint 3 — Full Flow (Dhanvi validates)
  ↓
Dhanvi: Final merge to main + Vercel deploy
```

---

## 40. Integration Checkpoints

### Checkpoint 1 — Hour 2 (Basic Auth + Trip Flow)

**Who validates:** Dhanvi
**Tests:**
- [ ] Sign up creates a user in DB
- [ ] Sign in returns session, middleware redirects to dashboard
- [ ] Dashboard loads (even if empty)
- [ ] Create Trip calls POST /api/trips, trip appears in My Trips list
- [ ] City search returns results from seeded DB

**Go/No-go:** All P0 API endpoints return correct envelopes

---

### Checkpoint 2 — Hour 4.5 (Itinerary + Discovery Connected)

**Who validates:** Dhanvi
**Tests:**
- [ ] Open a trip → itinerary days visible
- [ ] Add item to day → item persists in DB
- [ ] City detail page shows activities
- [ ] Activity card has "Add to Trip" action (even if partial)
- [ ] Budget page shows cost summary

**Go/No-go:** Core itinerary flow works end-to-end

---

### Checkpoint 3 — Hour 6.5 (Full Feature Validation)

**Who validates:** Dhanvi + full team
**Tests:**
- [ ] Full user journey: signup → create trip → add cities → add activities → view budget → share link
- [ ] Public share link accessible without login
- [ ] Profile page shows user data + edit works
- [ ] Calendar/timeline view shows items in order
- [ ] Mobile layout not broken

**Go/No-go:** Ship to Vercel

---

## 41. Four-Person Work Division

### Dhanvi — Team Leader + Integration Lead

| Module | Deliverable |
|--------|-------------|
| Repo Setup | GitHub repo, branch protection, `.env.example` |
| Auth UI | Login page, Signup page, auth forms |
| Dashboard | Home page with trip stats and quick actions |
| My Trips | Trip list page with status badges |
| Create Trip | Trip creation form with validation |
| User Profile | Profile page with edit form |
| Shared UI | Button, Input, Card, Badge, Modal, Spinner, EmptyState, ErrorState |
| Layout | Navbar, Sidebar, Footer |
| Integration | Runs all checkpoints, merges PRs, final Vercel deploy |

**Technical depth:** Supabase Auth client, SWR data fetching hooks (`useTrips`, `useProfile`), Tailwind styling system

---

### Yaksh — Technical Lead + Backend Architect

| Module | Deliverable |
|--------|-------------|
| Schema | `prisma/schema.prisma` with all models |
| Seed | 20 cities, 200 activities in `prisma/seed.ts` |
| Types | `src/types/index.ts` — published first |
| Auth middleware | `middleware.ts`, `requireAuth()` helper |
| Supabase lib | `src/lib/supabase/client.ts`, `server.ts` |
| Trip API | GET, POST, PATCH, DELETE `/api/trips/**` |
| Itinerary API | All `/api/trips/[id]/itinerary/**` endpoints |
| Budget API | All `/api/trips/[id]/budget/**` endpoints |
| Share API | POST/DELETE `/api/trips/[id]/share`, GET `/api/share/[token]` |
| City/Activity API | All `/api/cities/**` and `/api/activities/**` endpoints |
| User API | GET, PATCH `/api/users/me` |
| Validation | All Zod schemas in `src/lib/validation/` |
| Utils | `src/lib/utils/date.ts`, `budget.ts`, `share.ts` |

**Technical depth:** Prisma query optimization, auth session handling, budget calculation engine

---

### Deep — City/Activity Discovery Developer

| Module | Deliverable |
|--------|-------------|
| City Search Page | `/discover` page with search input and results |
| City Search Hook | `useCities(query)` — SWR + debounced search |
| CityCard | Card with image, name, country, activity count |
| City Detail Page | `/discover/[cityId]` with city info + activities |
| Activity Search | Searchable activity list with category filter tabs |
| ActivityCard | Card with image, name, category, cost, rating, "Add to Trip" button |
| useActivities | `useActivities(cityId, query, category)` hook |
| Integration prop | `ActivityCard` `onAddToItinerary(activity)` prop for Dhruv |

**Technical depth:** Debounced search (300ms), category filter state management, SWR key composition for search+filter

---

### Dhruv — Itinerary + UI/UX + QA Developer

| Module | Deliverable |
|--------|-------------|
| Itinerary Builder | `/trips/[id]/itinerary` — drag-drop day/item builder |
| DayCard | Collapsible day with city picker and item list |
| ItineraryItemCard | Item row with time, category icon, cost, edit/delete |
| AddItemModal | Modal to add item manually or from selected activity |
| Itinerary View | Read-only summary view |
| Budget Page | `/trips/[id]/budget` — summary + breakdown by category |
| BudgetSummary | Total budget, estimated, paid, remaining with progress bar |
| BudgetBreakdown | Category breakdown table |
| BudgetItemForm | Add standalone budget item form |
| Calendar Page | `/trips/[id]/calendar` — month grid + timeline list |
| TripCalendar | Month grid with trip days highlighted |
| TimelineView | Vertical chronological list |
| Public Share Page | `/share/[token]` — public read-only itinerary |
| QA | Runs Checkpoint tests, reports bugs |
| Mobile Polish | Responsive pass across all his pages |

**Technical depth:** `sortOrder` management for drag-drop, budget calculation display, timezone-aware date display, public page SEO metadata

---

## 42. Antigravity AI Prompts

---

### 🟦 PROMPT FOR DHANVI

```
You are building the GlobeTrotter travel planning app for the Odoo Hackathon.

Your role: Team Leader + Integration Lead + Auth & Dashboard Developer

Tech stack: Next.js 14 App Router, TypeScript, Tailwind CSS, Supabase Auth, SWR

CRITICAL RULES:
1. You own: src/app/(auth)/**, src/app/(dashboard)/dashboard/, src/app/(dashboard)/trips/ (list + create + profile), src/components/ui/**, src/components/auth/**, src/components/layout/**, src/components/trips/**, src/components/profile/**, src/hooks/useTrips.ts, src/hooks/useProfile.ts
2. You do NOT modify: src/app/api/**, src/types/index.ts, prisma/**, src/components/itinerary/**, src/components/discover/**
3. Import all types from @/types — never define your own entity types
4. All data fetching uses SWR and calls /api/* endpoints — never call Supabase DB directly from components
5. All UI must handle loading (Spinner), error (ErrorState), and empty (EmptyState) states

YOUR TASKS IN ORDER:
1. Initialize Next.js project: npx create-next-app@latest globetrotter --typescript --tailwind --app
2. Install: swr zod @supabase/supabase-js @supabase/ssr lucide-react date-fns
3. Create .env.example (see spec Section 30)
4. Create src/components/ui/ primitives: Button, Input, Card, Badge, Modal, Spinner, EmptyState, ErrorState
5. Create src/components/layout/: Navbar (with user avatar + logout), Sidebar (navigation links), Footer
6. Create (auth) route group: /login and /signup pages using Supabase Auth (email+password)
7. Create (dashboard) layout with Sidebar and Navbar
8. Create Dashboard home page: greeting, trip stats (total trips, upcoming trips, countries visited), recent trips section
9. Create My Trips page: grid of TripCards with status badges, filtered by status tabs
10. Create Create Trip page: form with title, description, start date, end date, budget, currency
11. Create User Profile page: display and edit user info, avatar upload to Supabase Storage
12. Build useTrips hook: useSWR('/api/trips'), create, update functions that call fetch + mutate()
13. Build useProfile hook: useSWR('/api/users/me'), update function

API CONTRACTS (consume these — Yaksh implements them):
- GET /api/trips → { data: { trips: Trip[], nextCursor, total } }
- POST /api/trips → { data: Trip }
- GET /api/users/me → { data: UserProfile }
- PATCH /api/users/me → { data: UserProfile }

DESIGN SYSTEM:
- Color palette: Primary blue (#3B82F6), Gray scale, Green for success, Red for error
- Font: Inter (Next.js default)
- Cards: rounded-xl shadow-sm border border-gray-100 p-6
- Buttons: primary (blue bg), secondary (white bg + border), danger (red bg)
- All inputs: rounded-lg border-gray-300 focus:ring-2 focus:ring-blue-500

INTEGRATION DUTIES:
- At Checkpoint 1 (Hour 2): validate auth flow + trip creation
- At Checkpoint 2 (Hour 4.5): validate itinerary + discover integration
- At Checkpoint 3 (Hour 6.5): run full user journey
- Review and merge all PRs to develop branch
- Final: merge develop → main, deploy to Vercel
```

---

### 🟨 PROMPT FOR YAKSH

```
You are building the GlobeTrotter travel planning app for the Odoo Hackathon.

Your role: Technical Lead + Backend Architect

Tech stack: Next.js 14 App Router, TypeScript, Prisma 5, Supabase (PostgreSQL + Auth), Zod

CRITICAL RULES:
1. You own: src/app/api/**, prisma/**, src/lib/**, src/types/index.ts, middleware.ts
2. You do NOT modify: any page files, any component files outside lib/ and api/
3. FIRST TASK: commit src/types/index.ts within 30 minutes — team is blocked without it
4. Second: deploy mock API endpoints returning hardcoded data matching spec contracts
5. Third: implement real DB logic replacing mocks
6. All Route Handlers must use requireAuth() before any DB access
7. All responses use envelope: { data: payload, error: null } or { data: null, error: "message" }
8. All monetary values returned as strings ("15.00" not 15.00)
9. All dates returned as "YYYY-MM-DD" strings

YOUR TASKS IN ORDER:

PHASE 1 (first 30 min) — Foundation:
1. Write prisma/schema.prisma (all 7 models per spec Section 7)
2. Run: npx prisma generate && npx prisma db push
3. Create Supabase DB trigger for user sync (spec Section 9)
4. Write src/types/index.ts (spec Section 14) — COMMIT IMMEDIATELY
5. Write src/lib/prisma.ts (singleton Prisma client)
6. Write src/lib/supabase/server.ts and client.ts
7. Write middleware.ts protecting /(dashboard)/** and /admin/**
8. Write src/lib/auth/middleware.ts: export async function requireAuth(request)

PHASE 2 (Hour 1–2) — Mock APIs (hardcoded responses):
Deploy all endpoints from spec Section 12 with mock data matching Section 13 contracts.
Priority order: /api/trips, /api/trips/[id]/itinerary, /api/cities, /api/cities/[id]/activities

PHASE 3 (Hour 2–4) — Real DB Implementation:
Replace mocks with real Prisma queries. Priority:
1. Trip CRUD (requireAuth + userId filter)
2. Itinerary days auto-creation on trip create
3. Itinerary items CRUD
4. City/Activity read endpoints
5. Budget calculation engine (src/lib/utils/budget.ts)
6. Share token generation (src/lib/utils/share.ts)
7. Public share endpoint (no auth required)
8. User profile GET/PATCH

PHASE 4 (Hour 4–5) — Seed Data:
Write prisma/seed.ts with 20 cities (at least 10 countries) and 10 activities per city.
Include: name, country, countryCode, description, imageUrl (use Unsplash URLs), latitude, longitude, timezone, category, durationMinutes, estimatedCost, rating
Run: npx prisma db seed

VALIDATION (Zod schemas in src/lib/validation/):
- trip.schema.ts: createTripSchema, updateTripSchema
- itinerary.schema.ts: createItemSchema, updateItemSchema  
- city.schema.ts, activity.schema.ts, budget.schema.ts, user.schema.ts

BUDGET ENGINE (src/lib/utils/budget.ts):
- calculateBudgetSummary(tripId): returns BudgetSummary type
- Auto-create BudgetItem when ItineraryItem with estimatedCost is added
- Auto-delete BudgetItem when linked ItineraryItem is deleted

SECURITY CHECKLIST:
- Every write endpoint: verify trip.userId === session.userId
- No userId from request body
- Parameterized Prisma queries only
- Admin endpoints: verify user.isAdmin === true

SHARE TOKEN (src/lib/utils/share.ts):
- generateShareToken(): 16-char random alphanumeric
- One active token per trip (deactivate old before creating new)
- Public endpoint /api/share/[token]: no requireAuth, returns PublicTripView
```

---

### 🟩 PROMPT FOR DEEP

```
You are building the GlobeTrotter travel planning app for the Odoo Hackathon.

Your role: City/Activity Discovery Developer

Tech stack: Next.js 14 App Router, TypeScript, Tailwind CSS, SWR

CRITICAL RULES:
1. You own: src/app/(dashboard)/discover/**, src/components/discover/**, src/hooks/useCities.ts, src/hooks/useActivities.ts
2. You do NOT modify: src/app/api/**, src/types/index.ts, prisma/**, src/components/itinerary/**
3. Import all types from @/types — use City, Activity, ActivityCategory types
4. All data comes from API calls — no hardcoded city/activity data
5. Always handle loading, error, and empty states in every component
6. Use 300ms debounce on all search inputs

API ENDPOINTS (Yaksh implements these — call them via SWR):
- GET /api/cities?q={query}&country={code}&limit=20 → { data: { cities: City[], nextCursor, total } }
- GET /api/cities/{cityId} → { data: City }
- GET /api/cities/{cityId}/activities?category={cat}&q={query} → { data: { activities: Activity[], nextCursor, total } }
- GET /api/activities?q={query}&cityId={id}&category={cat} → { data: { activities: Activity[], nextCursor, total } }

YOUR TASKS IN ORDER:

1. useCities hook (src/hooks/useCities.ts):
   - useSearchCities(query: string): debounced SWR call to /api/cities?q=...
   - useCityDetail(cityId: string): SWR call to /api/cities/[id]

2. useActivities hook (src/hooks/useActivities.ts):
   - useCityActivities(cityId, category?, query?): SWR call to /api/cities/[id]/activities
   - Key changes when category or query changes (triggers re-fetch)

3. CitySearch component (src/components/discover/CitySearch.tsx):
   - Search input with debounce (use setTimeout 300ms or useDebouncedValue)
   - Shows results in a grid of CityCards
   - Shows Spinner while loading
   - Shows EmptyState "No cities found" when no results
   - Shows ErrorState on fetch failure

4. CityCard component (src/components/discover/CityCard.tsx):
   - City image (with fallback placeholder)
   - City name + country flag emoji + country name
   - Brief description (truncated to 2 lines)
   - "View Activities" button → navigates to /discover/[cityId]
   - Hover effect: scale-105 transition

5. City Search Page (src/app/(dashboard)/discover/page.tsx):
   - Hero section with heading "Discover Your Next Adventure"
   - Search bar (CitySearch)
   - Results grid (3 cols desktop, 2 tablet, 1 mobile)
   - Initially show all cities (empty query = all cities)

6. City Detail Page (src/app/(dashboard)/discover/[cityId]/page.tsx):
   - City hero image + name + country + description
   - Activity count badge
   - Category filter tabs: All | Sightseeing | Food | Adventure | Culture | Shopping | Wellness | Transport
   - Activity search within city
   - Grid of ActivityCards

7. ActivityCard component (src/components/discover/ActivityCard.tsx):
   Props:
   - activity: Activity
   - onAddToItinerary?: (activity: Activity) => void  ← IMPORTANT: expose this prop
   
   Shows:
   - Activity image (with fallback)
   - Name + category badge (with icon from spec Section 15)
   - Rating stars (if available)
   - Estimated cost + duration
   - "Add to Trip" button (only visible if onAddToItinerary prop is provided)

8. ActivitySearch component (src/components/discover/ActivitySearch.tsx):
   - Search input for filtering activities within a city
   - Category filter tabs (All + each ActivityCategory)
   - Results count
   - Passes filtered activities to ActivityCard grid

INTEGRATION WITH DHRUV:
When user clicks "Add to Trip" on an ActivityCard:
- Call onAddToItinerary(activity) prop
- This prop is provided by Dhruv's AddItemModal when opened from the discover page
- You don't need to manage the modal state — just expose the callback

DESIGN NOTES:
- Category badge colors: FOOD=orange, CULTURE=purple, ADVENTURE=green, SIGHTSEEING=blue, SHOPPING=pink, WELLNESS=teal, TRANSPORT=gray, OTHER=gray
- Rating: show filled/empty stars (⭐) or numeric "4.8/5"
- Duration: format as "2h 30m" or "1h"
- Cost: format as "$15.00" using currency symbol map from spec Section 21
- Image fallback: gray placeholder with city/activity name initial

START IMMEDIATELY:
Even before Yaksh's real API is ready, start with useCities returning mock data:
const MOCK_CITIES = [{ id: '1', name: 'Tokyo', country: 'Japan', ... }]
Then replace with real SWR when /api/cities is available.
```

---

### 🟥 PROMPT FOR DHRUV

```
You are building the GlobeTrotter travel planning app for the Odoo Hackathon.

Your role: Itinerary + UI/UX + QA Developer

Tech stack: Next.js 14 App Router, TypeScript, Tailwind CSS, SWR, date-fns

CRITICAL RULES:
1. You own: src/app/(dashboard)/trips/[tripId]/**, src/app/share/**, src/components/itinerary/**, src/components/budget/**, src/components/calendar/**, src/hooks/useItinerary.ts, src/hooks/useBudget.ts
2. You do NOT modify: src/app/api/**, src/types/index.ts, prisma/**, src/components/discover/**
3. Import all types from @/types: ItineraryDay, ItineraryItem, BudgetSummary, BudgetItem, etc.
4. All data from SWR hooks — never call fetch() directly in components, use hooks
5. Always handle all three states: loading (Spinner), error (ErrorState), empty (EmptyState)
6. The public share page (/share/[token]) requires NO authentication

API ENDPOINTS (Yaksh implements — call via SWR):
- GET /api/trips/[id]/itinerary → { data: { tripId, days: ItineraryDay[] } }
- POST /api/trips/[id]/itinerary/days/[dayId]/items → { data: ItineraryItem }
- PATCH /api/trips/[id]/itinerary/days/[dayId]/items/[itemId] → { data: ItineraryItem }
- DELETE /api/trips/[id]/itinerary/days/[dayId]/items/[itemId] → { data: null }
- PATCH /api/trips/[id]/itinerary/days/[dayId] → update city/notes
- GET /api/trips/[id]/budget → { data: BudgetSummary }
- POST /api/trips/[id]/budget → add budget item
- POST /api/trips/[id]/share → { data: { shareToken } }
- GET /api/share/[token] → { data: PublicTripView }

YOUR TASKS IN ORDER:

1. useItinerary hook (src/hooks/useItinerary.ts):
   - useItinerary(tripId): SWR('/api/trips/[id]/itinerary') → returns { days, isLoading, error }
   - addItem(dayId, item): POST + mutate()
   - updateItem(dayId, itemId, updates): PATCH + mutate()
   - deleteItem(dayId, itemId): DELETE + mutate()
   - updateDay(dayId, updates): PATCH + mutate()

2. useBudget hook (src/hooks/useBudget.ts):
   - useBudget(tripId): SWR('/api/trips/[id]/budget') → returns { summary, isLoading, error }
   - addBudgetItem(item): POST + mutate()
   - updateBudgetItem(itemId, updates): PATCH + mutate()
   - deleteBudgetItem(itemId): DELETE + mutate()

3. ItineraryBuilder (src/components/itinerary/ItineraryBuilder.tsx):
   - Receives tripId prop
   - Renders DayCard for each day
   - Days are collapsed by default, expand on click
   - Shows day date, day number, assigned city name

4. DayCard (src/components/itinerary/DayCard.tsx):
   - Collapsible card (click header to expand/collapse)
   - Header: "Day 1 — Mar 1, 2025 — Tokyo" (city if assigned)
   - City picker: dropdown/search to assign a city to this day (calls GET /api/cities + updateDay)
   - Notes textarea for day notes
   - List of ItineraryItemCards sorted by sortOrder
   - "+ Add Activity" button → opens AddItemModal

5. ItineraryItemCard (src/components/itinerary/ItineraryItemCard.tsx):
   - Shows: category icon, title, startTime–endTime, duration, estimated cost
   - Edit button → opens populated AddItemModal
   - Delete button with confirm dialog
   - Drag handle for sortOrder reorder (update sortOrder via PATCH)

6. AddItemModal (src/components/itinerary/AddItemModal.tsx):
   - Modal with two tabs: "Search Activities" | "Custom Item"
   - "Search Activities" tab: renders Deep's ActivitySearch component with onAddToItinerary callback
   - "Custom Item" tab: form with title, category, startTime, endTime, duration, cost, notes
   - On submit: calls addItem() from useItinerary hook
   - Pre-fills form when editing existing item

7. Trip Detail page (src/app/(dashboard)/trips/[tripId]/page.tsx):
   - Trip header: title, dates, status badge, cover image
   - Navigation tabs: "Itinerary" | "Budget" | "Calendar"
   - Action buttons: "Share Trip" (→ generates share link), "Edit Trip"
   - Default tab: Itinerary (shows ItineraryBuilder)

8. Budget Page (src/app/(dashboard)/trips/[tripId]/budget/page.tsx):
   - BudgetSummary: total budget vs estimated with progress bar, remaining amount
   - BudgetBreakdown: table by category with amounts
   - Budget items list: label, category, amount, paid/unpaid toggle
   - "+ Add Expense" button → BudgetItemForm modal
   - Color coding: remaining > 0 = green, remaining < 0 = red

9. Calendar Page (src/app/(dashboard)/trips/[tripId]/calendar/page.tsx):
   - TripCalendar: month grid (use date-fns to generate calendar)
     - Trip days highlighted in blue
     - Non-trip days grayed out
     - Click a trip day → scroll to that day in TimelineView
   - TimelineView: vertical list of all days with their items
     - Each day: date header + city name
     - Each item: time range, category icon, title, cost

10. Public Share Page (src/app/share/[shareToken]/page.tsx):
    - Server component — fetch from /api/share/[token] server-side
    - If 404/error: show "This link is invalid or has expired" page
    - If valid: show read-only itinerary view
    - Show: trip title, dates, owner name, cover image
    - Show all days and items (no budget info)
    - "Plan Your Own Trip" CTA → /signup
    - Add Next.js metadata for OG tags (title, description for social sharing)

11. ItineraryView (src/components/itinerary/ItineraryView.tsx):
    - Read-only version of the itinerary (used in public share page)
    - Same structure as ItineraryBuilder but no edit/delete buttons

QA DUTIES (run at each integration checkpoint):
- Test full journey: create trip → add items → view budget → share link
- Test on mobile (375px width)
- Check for console errors
- Verify empty states on fresh trip
- Report bugs in GitHub Issues with [BUG] label

IMPORTANT — Share Integration:
In Trip Detail page, "Share Trip" button:
1. Calls POST /api/trips/[id]/share
2. Gets back { shareToken }
3. Constructs URL: `${process.env.NEXT_PUBLIC_APP_URL}/share/${shareToken}`
4. Shows copy-to-clipboard modal with the URL

MOBILE RESPONSIVENESS:
Ensure all your pages work at 375px:
- DayCards stack vertically
- Budget breakdown scrollable
- Calendar grid shows with smaller cells
- Timeline view full-width
```

---

*End of GlobeTrotter Master Specification v1.0*

---

> **Revision Policy:** Any change to `src/types/index.ts`, `prisma/schema.prisma`, or any API contract in Section 13 requires agreement from Yaksh + Dhanvi. Post changes in the team chat before committing.
