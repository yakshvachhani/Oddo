# 09. User Journey Analysis

**Analysis Date:** 2026-12-24

## Step-by-Step End-to-End Journey

1. **Opening the Website (`/`):** User lands on the Luxury Modern Travel editorial home page (`src/app/page.tsx`). Sees platform overview, featured Kyoto preview, and CTAs (`Begin Your Journey` / `Sign In` / `Open Dashboard`).
2. **Registering or Logging In (`/signup`, `/login`):** User signs in via Email/Password, Google OAuth, or Apple OAuth (`AuthShell`). Email signup sends verification link -> `/auth/callback` exchanges code -> redirects to `/dashboard`. Forgot password flows through `/forgot-password` -> `/auth/callback?next=/reset-password` -> `/reset-password`.
3. **Reaching the Dashboard (`/dashboard`):** Middleware verifies session. Dashboard displays user greeting, 4 metric cards, recent 3 trips, and bookmarked destinations. *(Currently blocked if Postgres DB is unreachable.)*
4. **Creating a Trip (`/trips/new`):** User enters title, dates, optional budget, currency, and status. Submitting `POST /api/trips` creates the `Trip` and auto-generates `ItineraryDay` records (`Day 1..N`), then navigates to `/trips/[tripId]/itinerary`.
5. **Selecting Destinations (`/discover`, `/discover/[cityId]`):** User searches seeded cities/activities, opens detail modals, bookmarks cities (`/api/saved-destinations`), or adds activities to a trip (`AddToTripModal`). User can also upload place photos (`PlacePhotoUpload`) and post community reviews (`CommunityReviews`) on `/discover`.
6. **Adding Itinerary Activities (`/trips/[tripId]/itinerary`):** User views the split-screen `ItineraryBuilder` (left) + `InteractiveTripMap` (right), expands days, adds/edits/reorders activities (`AddItemModal`). **Gap:** The map currently receives `activities={[]}` on this page, so added activities do not dynamically plot on the right-hand map.
7. **Setting a Budget & Adding Expenses (`/trips/[tripId]/budget`):** User views `BudgetSummary` (with animated `BudgetProgressRing`), `BudgetBreakdown`, and adds expenses via `BudgetItemForm` (`POST /api/trips/[tripId]/budget`), plus toggles paid status. **Gap:** Group splitting (`BudgetDashboard`) is not connected to this page.
8. **Managing Calendar Events (`/trips/[tripId]/calendar`):** User views the monthly `TripCalendar`, clicks a day to scroll the `TimelineView`, and downloads an `.ics` file via **Export .ics**. **Gap:** No direct event editing on the calendar grid itself.
9. **Adding Notes, Bookings & Documents:** **Broken Workflow:** Clicking `Bookings & Docs`, `Notes`, or `Map` in `TripHubNav` navigates to `/trips/[tripId]?tab=bookings|notes|map`, which fails to render those sections because `trips/[tripId]/page.tsx` only handles `itinerary`, `budget`, `calendar`, and `overview`.
10. **Sharing the Trip (`/trips/[tripId]` -> `/share/[shareToken]`):** Owner generates a share link (`POST /api/trips/[tripId]/share`), copies or shares via Twitter/WhatsApp. Public viewers see a sanitized itinerary (costs/notes hidden) and authenticated viewers can clone it (`POST /api/share/[shareToken]/copy`).
11. **Completing the Trip:** User can update trip status to `COMPLETED` via `PATCH /api/trips/[tripId]` (though no dedicated "Complete Trip" button is prominent in the UI; status is editable in forms/API).
