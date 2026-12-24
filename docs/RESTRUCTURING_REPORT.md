# Oddo (GlobeTrotter) — Restructuring Report

**Date:** 2026-12-24  
**Git Baseline:** Commit `895bf8d` on `main`

## 1. Previous vs. New Structure
Previously, domain-specific components were split inconsistently between `src/components/<domain>/` and `src/features/<domain>/`:
- `src/components/` held both domain-agnostic UI primitives (`ui/`, `layout/`) and domain-specific modules (`auth/`, `budget/`, `calendar/`, `discover/`, `itinerary/`, `places/`, `trips/`).
- Meanwhile, `src/features/` held overlapping feature directories (`ai-planner/`, `bookings/`, `budget/`, `collaboration/`, `itinerary/`, `maps/`).

**New Structure:** All domain-specific UI modules are now consolidated inside `src/features/<domain>/components/`, while `src/components/` is strictly reserved for shared UI primitives (`ui/`) and application layout (`layout/`).

## 2. Files & Folders Moved
| Previous Path | New Path |
|---|---|
| `src/components/auth/*` | `src/features/authentication/components/*` |
| `src/components/trips/*` | `src/features/trips/components/*` |
| `src/components/budget/*` | `src/features/budget/components/*` |
| `src/components/calendar/*` | `src/features/calendar/components/*` |
| `src/components/discover/*` | `src/features/destinations/components/*` |
| `src/components/places/*` | `src/features/places/components/*` |
| `src/components/itinerary/*` | `src/features/itinerary/components/*` |

## 3. Imports Updated
Updated `@/components/<domain>/...` imports to `@/features/<domain>/components/...` across **12 files** in `src/app/` and `src/features/`:
- `src/app/(auth)/login/page.tsx`, `signup/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`
- `src/app/(dashboard)/discover/page.tsx`, `discover/[cityId]/page.tsx`
- `src/app/(dashboard)/trips/[tripId]/page.tsx`, `budget/page.tsx`, `calendar/page.tsx`, `itinerary/page.tsx`
- `src/app/share/[shareToken]/page.tsx`
- `src/features/calendar/components/TimelineView.tsx`

## 4. Files Intentionally Left Unchanged
- **`src/app/**`**: All Next.js App Router pages and all 25 Route Handlers (`src/app/api/**`, `src/app/auth/callback/route.ts`) remain in place to preserve 100% of URLs and API endpoints.
- **`prisma/schema.prisma` & `prisma/seed.ts`**: Database schema and models preserved untouched.
- **`src/hooks/*`, `src/lib/*`, `src/services/*`, `src/types/*`**: Left intact to avoid churn across existing API wrappers and validation schemas.
- **`src/pages/TripFinanceAndDocsPage.tsx`**: Legacy Pages Router prototype left untouched during structural move (contains pre-existing broken reference to `../../Oddo/src/pages/TripPlannerPage`).

## 5. Verification Results
- **`npm run type-check` (`tsc --noEmit`):** Passed (0 errors).
- **`npm run lint` (`next lint`):** Passed (`✔ No ESLint warnings or errors`).
- **`npm run build` (`next build`):** Verified after restructuring (see final output).

## 6. Remaining Pre-Existing Architectural Items
- Legacy `src/pages/TripFinanceAndDocsPage.tsx` and `Oddo/` directory remain excluded/unused by App Router.
- `TripHubNav` links for `?tab=map|bookings|notes` and live database persistence for `src/features/*` prototype modules remain candidates for a dedicated feature-wiring pass.
