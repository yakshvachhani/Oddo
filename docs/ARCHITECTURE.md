# Oddo (GlobeTrotter) — Architecture Guide

## 1. Final Folder Structure
```text
oddo/
├── prisma/
│   ├── schema.prisma               # 17 PostgreSQL models
│   └── seed.ts                     # Cities & activities seed script
├── supabase/
│   ├── config.jsonc                # Supabase CLI project configuration
│   └── README.md
├── docs/
│   ├── ARCHITECTURE.md             # System architecture & engineering conventions
│   ├── RESTRUCTURING_REPORT.md     # Before/after restructuring log
│   └── MASTER_SPECIFICATION.md
├── src/
│   ├── middleware.ts               # Supabase session refresh & route protection
│   ├── app/                        # Next.js App Router (pages, layouts, API routes)
│   │   ├── (auth)/                 # login, signup, forgot-password, reset-password
│   │   ├── (dashboard)/            # dashboard, trips, discover, profile
│   │   ├── auth/callback/          # OAuth & email verification callback route
│   │   ├── share/[shareToken]/     # Public itinerary share page
│   │   └── api/                    # 24 RESTful Route Handlers
│   ├── features/                   # Feature-based domain modules
│   │   ├── ai-planner/             # AIPlannerPanel
│   │   ├── authentication/         # AuthShell, GoogleIcon, AppleIcon
│   │   ├── bookings/               # BookingsAndDocsHub
│   │   ├── budget/                 # BudgetDashboard, debtCalculator, BudgetSummary, BudgetProgressRing, BudgetBreakdown, BudgetItemForm
│   │   ├── calendar/               # TripCalendar, TimelineView
│   │   ├── collaboration/          # CollaborationAndJournal
│   │   ├── destinations/           # CitySearch, CityCard, CityDetail, ActivitySearch, ActivityCard, ActivityDetailModal, AddToTripModal
│   │   ├── itinerary/              # ItineraryBuilder, DayCard, ItineraryItemCard, AddItemModal, ItineraryView, DayTimeline, PackingChecklist, TripFormModal, itineraryUtils, useItineraryState
│   │   ├── maps/                   # InteractiveTripMap, NearbyDiscoveryPanel, RouteMetricsBar, routeOptimizer
│   │   ├── places/                 # PlacePhotoUpload, CommunityReviews
│   │   └── trips/                  # TripHubNav
│   ├── components/                 # Genuinely shared, domain-agnostic UI & layout
│   │   ├── layout/                 # Navbar
│   │   └── ui/                     # Badge, Button, Card, EmptyState, ErrorState, Input, Modal, Spinner
│   ├── hooks/                      # Shared SWR & Supabase React hooks
│   ├── lib/                        # Infrastructure, API clients, auth helpers, utils, Zod schemas
│   │   ├── api/                    # Typed fetch wrappers
│   │   ├── auth/                   # requireAuth, requireUser, requireTripOwnership, withErrorHandler
│   │   ├── supabase/               # Browser & Server SSR Supabase clients
│   │   ├── utils/                  # budget, calendarExport, costEstimator, date, share, urlImport
│   │   ├── validation/             # Zod schemas
│   │   └── prisma.ts               # Singleton PrismaClient
│   ├── services/                   # Domain service adapters (aiPlanner, currency, export, places)
│   └── types/                      # Shared TypeScript contracts
```

## 2. Purpose of Major Folders
- **`src/app/`**: Strictly reserved for Next.js App Router pages, layouts, and API route handlers. No domain UI primitives live here.
- **`src/features/`**: Domain-driven modules grouping feature-specific UI components, algorithms, and state hooks together.
- **`src/components/ui/` & `src/components/layout/`**: Reusable design-system primitives (`Button`, `Card`, `Modal`, `Input`, `Badge`, etc.) and shared application shell (`Navbar`).
- **`src/hooks/`**: SWR-backed data hooks (`useTrips`, `useItinerary`, `useBudget`, `useCities`, `useActivities`, `useProfile`, `useSavedDestinations`, `useAuth`, `useTripRealtime`).
- **`src/lib/`**: Core infrastructure (`prisma`, `supabase`, `auth/helpers`), Zod validation schemas, client API wrappers, and pure utilities.
- **`src/services/`**: External/adapter services (`aiPlannerService`, `currencyService`, `exportService`, `placesService`).

## 3. Backend, Auth & Database Organization
- **Authentication & Authorization (`src/middleware.ts`, `src/lib/auth/helpers.ts`):** Supabase SSR cookies validate user sessions. `requireAuth` derives `userId` strictly from the verified session and upserts the Prisma `User` row automatically. `requireTripOwnership` enforces resource ownership.
- **API Routes (`src/app/api/`):** Follow Next.js App Router `route.ts` conventions with Zod validation and `withErrorHandler` / `apiSuccess` standardized `{ data, error }` JSON envelopes.
- **Database (`prisma/schema.prisma`):** 17 PostgreSQL models managed via Prisma.

## 4. Import Alias & Naming Conventions
- **Path Alias:** Always import via `@/` (`@/features/...`, `@/components/ui/...`, `@/lib/...`, `@/hooks/...`, `@/services/...`, `@/types`). Avoid deep relative `../../` imports across feature boundaries.
- **Naming:**
  - Components: `PascalCase.tsx` (e.g., `BudgetProgressRing.tsx`)
  - Hooks: `useCamelCase.ts` (e.g., `useTripRealtime.ts`)
  - Utilities & services: `camelCase.ts` (e.g., `calendarExport.ts`)
  - Feature folders: `kebab-case` or lowercase (`ai-planner`, `authentication`, `trips`).

## 5. Guidelines for Adding New Code
- **New Feature:** Create `src/features/<feature-name>/components/` (and `hooks/` or `utils/` as needed) and expose clean page entry points in `src/app/`.
- **New Reusable UI Primitive:** Add to `src/components/ui/` only if it has zero domain-specific knowledge.
- **New API Endpoint:** Add `src/app/api/<resource>/route.ts`, wrap handlers in `withErrorHandler`, call `requireAuth` or `requireTripOwnership`, and validate payloads with Zod schemas in `src/lib/validation/`.
