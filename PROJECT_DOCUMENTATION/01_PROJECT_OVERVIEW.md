# 01. Project Overview — Oddo / GlobeTrotter

**Analysis Date:** 2026-12-24  
**Project Name:** `globetrotter` (directory: `oddo`, Supabase CLI config `project_id`: `Oddo`)  
**Version:** `0.1.0`  

## 1. Project Purpose
GlobeTrotter (Oddo) is a full-stack travel planning and management web application designed to unify destination discovery, day-by-day itinerary building, interactive mapping, budget/expense tracking, calendar visualization, trip sharing, and community place reviews/photos under a **Luxury Modern Travel** design system.

## 2. Technology Stack (Verified from `package.json` & Configs)
- **Framework:** Next.js `14.2.29` (primarily App Router under `src/app/`, with a legacy Pages Router file at `src/pages/TripFinanceAndDocsPage.tsx`)
- **Language:** TypeScript `5.8.3` (`strict: true`)
- **UI Library:** React `18.3.1`, Tailwind CSS `3.4.17`, `class-variance-authority` `0.7.1`, `clsx` `2.1.1`, `tailwind-merge` `2.6.0`, `lucide-react` `0.513.0`
- **Database & ORM:** PostgreSQL (Supabase) + Prisma `6.8.2` (`@prisma/client`)
- **Authentication & Storage & Realtime:** Supabase (`@supabase/supabase-js` `2.49.9`, `@supabase/ssr` `0.6.1`)
- **Data Fetching:** SWR `2.3.3` + `fetch` client (`src/lib/api/client.ts`)
- **Validation:** Zod `3.25.67`
- **Date Utilities:** `date-fns` `3.6.0`
- **Tooling:** ESLint `8.57.1` (`eslint-config-next`), `dotenv-cli`, `ts-node`, Supabase CLI (devDependency `supabase`)

## 3. Architecture Overview
The codebase exhibits **two distinct architectural layers** that reflect parallel feature development:
1. **Primary Production Architecture (`src/app/**` + `src/components/**` + `src/hooks/**` + `src/lib/**` + Prisma):**
   - Server-rendered and client-rendered Next.js App Router pages under `(auth)` and `(dashboard)` plus `/share/[shareToken]`.
   - 25 Route Handlers (`24` under `src/app/api/**`, `1` at `src/app/auth/callback/route.ts`) protected by `requireAuth` / `requireTripOwnership` (`src/lib/auth/helpers.ts`) and validated with Zod schemas (`src/lib/validation/*.ts`).
   - Persistence via Prisma (`src/lib/prisma.ts`) to 17 PostgreSQL models (`prisma/schema.prisma`), plus Supabase Storage (`src/app/api/photos/upload/route.ts`) and Supabase Postgres (`src/app/api/reviews/route.ts`).
2. **Modular Feature Suite (`src/features/**` + `src/services/**` + `src/pages/TripFinanceAndDocsPage.tsx`):**
   - Standalone feature modules (`AIPlannerPanel`, `BookingsAndDocsHub`, `BudgetDashboard`, `CollaborationAndJournal`, `DayTimeline`, `PackingChecklist`, `InteractiveTripMap`, `NearbyDiscoveryPanel`, `RouteMetricsBar`).
   - **Important Architectural Finding:** While `InteractiveTripMap` is embedded into `/trips/[tripId]/itinerary`, several `src/features/*` components (`BudgetDashboard`, `BookingsAndDocsHub`, `CollaborationAndJournal`, `PackingChecklist`, `AIPlannerPanel`) use local React state / `localStorage` / offline catalogs instead of calling the corresponding Prisma API routes (`/api/trips/[tripId]/bookings`, `/notes`, `/packing`), and are wired primarily in the legacy `src/pages/TripFinanceAndDocsPage.tsx` (which also contains a broken import referencing `../../Oddo/src/pages/TripPlannerPage`).
