# 02. Complete Folder Structure

**Analysis Date:** 2026-12-24

## 1. Root Directory Tree
```text
oddo/
├── .env.example
├── .env.local                  (gitignored — contains environment credentials)
├── .eslintrc.json
├── .gitignore
├── next-env.d.ts
├── next.config.js
├── package.json
├── package-lock.json
├── postcss.config.js
├── README.md
├── tailwind.config.js
├── tsconfig.json
├── docs/
│   └── MASTER_SPECIFICATION.md
├── Oddo/                       (archived/duplicate config files; excluded in tsconfig.json)
├── prisma/
│   ├── schema.prisma           (17 models)
│   └── seed.ts                 (20 cities + activities seed)
├── supabase/
│   ├── config.jsonc
│   ├── README.md
│   └── .gitignore
├── research/                   (competitor research markdown reports)
├── PROJECT_DOCUMENTATION/      (this documentation suite)
└── src/
    ├── middleware.ts
    ├── README.md
    ├── app/
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── page.tsx
    │   ├── (auth)/
    │   │   ├── forgot-password/page.tsx
    │   │   ├── login/page.tsx
    │   │   ├── reset-password/page.tsx
    │   │   └── signup/page.tsx
    │   ├── (dashboard)/
    │   │   ├── layout.tsx
    │   │   ├── dashboard/page.tsx
    │   │   ├── discover/
    │   │   │   ├── page.tsx
    │   │   │   └── [cityId]/page.tsx
    │   │   ├── profile/page.tsx
    │   │   └── trips/
    │   │       ├── page.tsx
    │   │       ├── new/page.tsx
    │   │       └── [tripId]/
    │   │           ├── page.tsx
    │   │           ├── budget/page.tsx
    │   │           ├── calendar/page.tsx
    │   │           └── itinerary/page.tsx
    │   ├── auth/
    │   │   └── callback/route.ts
    │   ├── share/
    │   │   └── [shareToken]/page.tsx
    │   └── api/
    │       ├── activities/route.ts
    │       ├── ai/assistant/route.ts
    │       ├── cities/
    │       │   ├── route.ts
    │       │   └── [cityId]/
    │       │       ├── route.ts
    │       │       └── activities/route.ts
    │       ├── photos/upload/route.ts
    │       ├── reviews/route.ts
    │       ├── saved-destinations/
    │       │   ├── route.ts
    │       │   └── [cityId]/route.ts
    │       ├── share/
    │       │   └── [shareToken]/
    │       │       ├── route.ts
    │       │       └── copy/route.ts
    │       ├── trips/
    │       │   ├── route.ts
    │       │   └── [tripId]/
    │       │       ├── route.ts
    │       │       ├── bookings/route.ts
    │       │       ├── budget/
    │       │       │   ├── route.ts
    │       │       │   └── [itemId]/route.ts
    │       │       ├── itinerary/
    │       │       │   ├── route.ts
    │       │       │   └── days/[dayId]/
    │       │       │       ├── route.ts
    │       │       │       └── items/
    │       │       │           ├── route.ts
    │       │       │           └── [itemId]/route.ts
    │       │       ├── notes/route.ts
    │       │       ├── packing/route.ts
    │       │       └── share/route.ts
    │       └── users/me/route.ts
    ├── components/
    │   ├── auth/AuthShell.tsx
    │   ├── budget/ (BudgetBreakdown.tsx, BudgetItemForm.tsx, BudgetProgressRing.tsx, BudgetSummary.tsx)
    │   ├── calendar/ (TimelineView.tsx, TripCalendar.tsx)
    │   ├── discover/ (ActivityCard.tsx, ActivityDetailModal.tsx, ActivitySearch.tsx, AddToTripModal.tsx, CityCard.tsx, CityDetail.tsx, CitySearch.tsx, index.ts)
    │   ├── itinerary/ (AddItemModal.tsx, DayCard.tsx, ItineraryBuilder.tsx, ItineraryItemCard.tsx, ItineraryView.tsx)
    │   ├── layout/Navbar.tsx
    │   ├── places/ (CommunityReviews.tsx, PlacePhotoUpload.tsx)
    │   ├── trips/TripHubNav.tsx
    │   └── ui/ (Badge.tsx, Button.tsx, Card.tsx, EmptyState.tsx, ErrorState.tsx, Input.tsx, Modal.tsx, Spinner.tsx)
    ├── features/
    │   ├── ai-planner/ (AIPlannerPanel.tsx, index.ts)
    │   ├── bookings/ (BookingsAndDocsHub.tsx, index.ts)
    │   ├── budget/ (BudgetDashboard.tsx, debtCalculator.ts, index.ts)
    │   ├── collaboration/ (CollaborationAndJournal.tsx, index.ts)
    │   ├── itinerary/ (DayTimeline.tsx, PackingChecklist.tsx, TripFormModal.tsx, itineraryUtils.ts, itineraryUtils.test.ts, useItineraryState.ts, index.ts)
    │   └── maps/ (InteractiveTripMap.tsx, NearbyDiscoveryPanel.tsx, RouteMetricsBar.tsx, routeOptimizer.ts, routeOptimizer.test.ts, index.ts)
    ├── hooks/ (9 files: useActivities, useAuth, useBudget, useCities, useItinerary, useProfile, useSavedDestinations, useTripRealtime, useTrips)
    ├── lib/
    │   ├── prisma.ts
    │   ├── api/ (11 files)
    │   ├── auth/helpers.ts
    │   ├── supabase/ (client.ts, server.ts)
    │   ├── utils/ (budget.ts, calendarExport.ts, costEstimator.ts, date.ts, share.ts, urlImport.ts)
    │   └── validation/ (budget.schema.ts, city.schema.ts, itinerary.schema.ts, trip.schema.ts, user.schema.ts)
    ├── pages/ (TripFinanceAndDocsPage.tsx, _app.tsx — legacy Pages Router)
    ├── services/ (aiPlannerService.ts, currencyService.ts, exportService.ts, placesService.ts)
    └── types/ (index.ts, trip.ts)
```

## 2. Key File Explanations & Status
| File | Location | Purpose | Actively Used? | Technical Notes |
|---|---|---|---|---|
| `middleware.ts` | `src/middleware.ts` | Refreshes Supabase session cookies and protects `/dashboard`, `/trips`, `/discover`, `/profile`, `/admin` | Yes | Clean; redirects logged-in users away from `/login` & `/signup` |
| `helpers.ts` | `src/lib/auth/helpers.ts` | `requireAuth`, `requireUser`, `requireTripOwnership`, `requireAdmin`, `withErrorHandler` | Yes | Upserts Prisma `User` in `requireAuth`; throws 401/403/404/500 cleanly |
| `prisma.ts` | `src/lib/prisma.ts` | Singleton `PrismaClient` | Yes | Safe for dev hot-reload |
| `schema.prisma` | `prisma/schema.prisma` | 17 relational Postgres models | Yes | Blocked at runtime when DB port 5432/6543 is unreachable (`P1001`) |
| `TripFinanceAndDocsPage.tsx` | `src/pages/TripFinanceAndDocsPage.tsx` | Legacy prototype page combining `src/features/*` | Partially / Legacy | Imports `../../Oddo/src/pages/TripPlannerPage` (broken path) & uses hardcoded `SAMPLE_TRIP` |
| `Oddo/` | `Oddo/` | Duplicate config root | No (Unused) | Excluded in `tsconfig.json` |
