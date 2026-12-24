# 04. Page and Routing Documentation

**Analysis Date:** 2026-12-24  
**Total Discovered Pages:** `16` App Router pages (`src/app/**/page.tsx`) + `1` legacy Pages Router page (`src/pages/TripFinanceAndDocsPage.tsx`) = **17 pages**.

## 1. Route Inventory Table

| Route URL | File Path | Auth Required | Main UI & Actions | APIs Called | Loading / Error / Empty States |
|---|---|---|---|---|---|
| `/` | `src/app/page.tsx` | Public (SSR checks user) | Luxury editorial landing page, featured Kyoto preview, 3 pillars, 4 destination cards | Supabase `auth.getUser()` (SSR) | N/A (static/SSR) |
| `/login` | `src/app/(auth)/login/page.tsx` | Public (redirects if authed) | Google/Apple OAuth, email/password form, forgot password link | Supabase Auth | Spinner button, error banner, reset success banner |
| `/signup` | `src/app/(auth)/signup/page.tsx` | Public (redirects if authed) | Google/Apple OAuth, registration form, email verification state | Supabase Auth | Spinner button, error banner, verification screen |
| `/forgot-password` | `src/app/(auth)/forgot-password/page.tsx` | Public | Email input to trigger recovery link | Supabase Auth | Spinner button, sent confirmation, error banner |
| `/reset-password` | `src/app/(auth)/reset-password/page.tsx` | Recovery session | New password & confirmation form | Supabase Auth | Spinner button, validation/error banner |
| `/auth/callback` | `src/app/auth/callback/route.ts` | Public (OAuth/Email code) | Exchanges auth `code` for session & redirects to `next` or `/dashboard` | Supabase Auth | Redirects to `/login?error=auth_callback_failed` on failure |
| `/dashboard` | `src/app/(dashboard)/dashboard/page.tsx` | Protected (middleware) | Hero banner, 4 stat cards, recent 3 trips, saved destinations grid | `/api/trips`, `/api/saved-destinations`, `/api/users/me` | `Spinner`, `EmptyState` for 0 trips |
| `/trips` | `src/app/(dashboard)/trips/page.tsx` | Protected | Status filter pills, search input, trip grid, delete confirmation modal | `GET /api/trips`, `DELETE /api/trips/[tripId]` | `Spinner`, `EmptyState`, error alert |
| `/trips/new` | `src/app/(dashboard)/trips/new/page.tsx` | Protected | Create trip form (title, dates, budget, currency, status, description) | `POST /api/trips` | Inline Zod errors, submit spinner, server error alert |
| `/trips/[tripId]` | `src/app/(dashboard)/trips/[tripId]/page.tsx` | Protected | Trip Hub with hero header, Share modal, tabs (`itinerary`, `budget`, `calendar`, `overview`) | `/api/trips/[tripId]`, `/itinerary`, `/budget`, `/share` | `Spinner`, `ErrorState` with retry |
| `/trips/[tripId]/itinerary` | `src/app/(dashboard)/trips/[tripId]/itinerary/page.tsx` | Protected | `TripHubNav` + split-screen `ItineraryBuilder` (left) + `InteractiveTripMap` (right) | `/api/trips/[tripId]`, `/itinerary/**` | `Spinner`, `ErrorState` |
| `/trips/[tripId]/budget` | `src/app/(dashboard)/trips/[tripId]/budget/page.tsx` | Protected | `BudgetSummary` (with `BudgetProgressRing`), `BudgetBreakdown`, `BudgetItemForm` | `/api/trips/[tripId]`, `/budget/**`, `/itinerary` | `Spinner`, `ErrorState` |
| `/trips/[tripId]/calendar` | `src/app/(dashboard)/trips/[tripId]/calendar/page.tsx` | Protected | `TripHubNav`, `.ics` Export button, `TripCalendar` monthly grid, `TimelineView` | `/api/trips/[tripId]`, `/itinerary` | `Spinner`, `ErrorState` |
| `/discover` | `src/app/(dashboard)/discover/page.tsx` | Protected | Tab switcher (Cities vs Activities), `CitySearch`, `ActivitySearch`, `PlacePhotoUpload`, `CommunityReviews` | `/api/cities`, `/api/activities`, `/api/photos/upload`, `/api/reviews` | Handled inside child components |
| `/discover/[cityId]` | `src/app/(dashboard)/discover/[cityId]/page.tsx` | Protected | City banner, bookmark toggle, city activities list, add-to-trip modal | `/api/cities/[cityId]`, `/activities`, `/saved-destinations` | `PageSpinner`, `ErrorState` |
| `/profile` | `src/app/(dashboard)/profile/page.tsx` | Protected | Edit profile (name, bio, currency, avatar), saved destinations list, delete account modal | `GET/PATCH/DELETE /api/users/me`, `/api/saved-destinations` | `Spinner`, save confirmation, delete modal |
| `/share/[shareToken]` | `src/app/share/[shareToken]/page.tsx` | Public | Read-only shared itinerary, copy link, Twitter/WhatsApp share, copy-to-my-trips | `GET /api/share/[shareToken]`, `POST /copy` | `Spinner`, friendly invalid/expired link screen |
| Legacy: `/TripFinanceAndDocsPage` | `src/pages/TripFinanceAndDocsPage.tsx` | None (broken) | Legacy Pages Router tab wrapper with hardcoded `SAMPLE_TRIP` | None | None |

## 2. Routing & Navigation Issues Identified
1. **Broken `TripHubNav` Tab Links:** `src/components/trips/TripHubNav.tsx` renders links to `/trips/${tripId}?tab=map`, `?tab=bookings`, and `?tab=notes`. However, `src/app/(dashboard)/trips/[tripId]/page.tsx` only recognizes `itinerary`, `budget`, `calendar`, and `overview`. Clicking `Map`, `Bookings & Docs`, or `Notes` does not render those modules.
2. **Orphaned Middleware Protection:** `src/middleware.ts` checks `pathname.startsWith('/admin')`, yet no `/admin` page exists in `src/app/`.
3. **Legacy Pages Router Conflict/Dead Code:** `src/pages/TripFinanceAndDocsPage.tsx` and `src/pages/_app.tsx` exist alongside App Router (`src/app/`). `TripFinanceAndDocsPage.tsx` imports `../../Oddo/src/pages/TripPlannerPage` (which does not exist).
4. **Inconsistent Page Styling:** Some inner pages (`trips/[tripId]/page.tsx`, `trips/new/page.tsx`, `discover/page.tsx`) still contain leftover Tailwind utility fragments from the earlier blue/slate theme (e.g., `bg-[#F8F6F1]0/10` where `bg-blue-500/10` became `bg-[#F8F6F1]0/10` during bulk replacement, or `from-primary-900 via-primary-800 to-indigo-900`).
