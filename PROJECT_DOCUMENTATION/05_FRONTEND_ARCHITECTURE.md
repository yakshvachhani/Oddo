# 05. Frontend Architecture

**Analysis Date:** 2026-12-24

## 1. Component & Hook Inventory
- **UI Primitives (`src/components/ui/` — 8 files):** `Badge`, `Button` (CVA variants: `primary`, `secondary`, `accent`, `ghost`, `danger`, `link`), `Card` (+ subcomponents), `EmptyState`, `ErrorState`, `Input` (+ `Textarea`), `Modal`, `Spinner` (+ `PageSpinner`).
- **Layout & Navigation (`src/components/layout/`, `src/components/trips/`):** `Navbar` (Midnight Navy sticky header + mobile drawer + user dropdown), `TripHubNav` (horizontal sub-tabs).
- **Domain Components (`src/components/` — 21 files):**
  - `auth/AuthShell.tsx` (split editorial auth layout + Google/Apple SVGs)
  - `budget/` (`BudgetSummary`, `BudgetProgressRing`, `BudgetBreakdown`, `BudgetItemForm`)
  - `calendar/` (`TripCalendar`, `TimelineView`)
  - `discover/` (`CitySearch`, `CityCard`, `CityDetail`, `ActivitySearch`, `ActivityCard`, `ActivityDetailModal`, `AddToTripModal`)
  - `itinerary/` (`ItineraryBuilder`, `DayCard`, `ItineraryItemCard`, `AddItemModal`, `ItineraryView`)
  - `places/` (`PlacePhotoUpload`, `CommunityReviews`)
- **Feature Modules (`src/features/` — 10 TSX files):** `AIPlannerPanel`, `BookingsAndDocsHub`, `BudgetDashboard`, `CollaborationAndJournal`, `DayTimeline`, `PackingChecklist`, `TripFormModal`, `InteractiveTripMap`, `NearbyDiscoveryPanel`, `RouteMetricsBar`.
- **Custom Hooks (`src/hooks/` — 9 files):** `useAuth`, `useTrips`, `useItinerary`, `useBudget`, `useCities`, `useActivities`, `useProfile`, `useSavedDestinations`, `useTripRealtime`.

## 2. State Management, Data Fetching & Validation
- **Server State:** Managed via **SWR** (`swr`) inside `useTrips`, `useItinerary`, `useBudget`, `useCities`, `useActivities`, `useProfile`, `useSavedDestinations`, and `CommunityReviews`.
- **API Client:** Centralized fetch wrapper in `src/lib/api/client.ts` plus domain wrappers (`src/lib/api/*.ts`).
- **Local / Prototype State:** `useItineraryState.ts`, `BudgetDashboard.tsx`, `BookingsAndDocsHub.tsx`, `CollaborationAndJournal.tsx`, and `PackingChecklist.tsx` manage state via React `useState` and `localStorage` rather than SWR/API hooks.
- **Validation:** Zod schemas in `src/lib/validation/*.ts` (`trip.schema.ts`, `itinerary.schema.ts`, `budget.schema.ts`, `city.schema.ts`, `user.schema.ts`) shared across frontend forms and API routes.

## 3. Architectural Strengths & Weaknesses
- **Strengths:** Clean UI primitive library (`cva` + Tailwind), strong TypeScript strictness, consistent SWR caching/mutation pattern in `src/hooks/`, and clean `AuthShell` + `Navbar` separation.
- **Oversized Components:** `trips/[tripId]/page.tsx` (509 lines), `BudgetDashboard.tsx` (387 lines), `AIPlannerPanel.tsx` (341 lines), `InteractiveTripMap.tsx` (332 lines), `BookingsAndDocsHub.tsx` (330 lines), `ItineraryBuilder.tsx` (328 lines), `DayTimeline.tsx` (276 lines).
- **Duplicate / Parallel Systems:**
  - Two separate TypeScript type files exist: `src/types/index.ts` (aligned with Prisma/API) and `src/types/trip.ts` (aligned with `src/features/*`).
  - Two separate itinerary implementations exist: `src/components/itinerary/ItineraryBuilder.tsx` (DB-backed) vs `src/features/itinerary/DayTimeline.tsx` (local-state).
  - Two separate budget dashboards exist: `src/components/budget/*` (DB-backed) vs `src/features/budget/BudgetDashboard.tsx` (local-state).
  - Two separate `.ics` exporters exist: `src/lib/utils/calendarExport.ts` (used in `calendar/page.tsx`) vs `src/services/exportService.ts` (used in `BookingsAndDocsHub.tsx`).
- **CSS Defect Found:** Bulk class replacements in a few files produced invalid Tailwind classes like `bg-[#F8F6F1]0/10` or `bg-[#879786]/150/20` (seen in `discover/page.tsx`, `trips/[tripId]/page.tsx`, and `BudgetSummary.tsx`), which silently fail to apply opacity modifiers.
