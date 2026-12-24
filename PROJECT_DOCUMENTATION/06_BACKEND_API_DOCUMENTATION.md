# 06. Backend & API Documentation

**Analysis Date:** 2026-12-24  
**Total Route Files:** `24` under `src/app/api/**` + `1` at `src/app/auth/callback/route.ts` = **25 route files**.

## 1. Endpoint Inventory

| Endpoint | Methods | Purpose | Auth | Validation | Database Models | Status & Notes |
|---|---|---|---|---|---|---|
| `/auth/callback` | `GET` | Exchange OAuth/email verification code for session | Public | Safe relative `next` check | Supabase Auth | Working |
| `/api/users/me` | `GET`, `PATCH`, `DELETE` | Fetch, update, or delete current user profile | `requireUser` | `updateProfileSchema` | `User` | Working (requires DB) |
| `/api/trips` | `GET`, `POST` | List user's trips (cursor paginated) & create trip + auto-generate `ItineraryDay`s | `requireAuth` | `createTripSchema` | `Trip`, `ItineraryDay` | Working (requires DB) |
| `/api/trips/[tripId]` | `GET`, `PATCH`, `DELETE` | Get, update, or delete single trip | `requireAuth` / `requireTripOwnership` | `updateTripSchema` | `Trip` | Working (requires DB) |
| `/api/trips/[tripId]/itinerary` | `GET` | Fetch full itinerary (`days` + `city` + ordered `items`) | `requireTripOwnership` | — | `ItineraryDay`, `City`, `ItineraryItem`, `Activity` | Working (requires DB) |
| `/api/trips/[tripId]/itinerary/days/[dayId]` | `PATCH`, `DELETE` | Update day's `cityId`/`notes` or delete day | `requireTripOwnership` | `updateItineraryDaySchema` | `ItineraryDay` | Working (requires DB) |
| `/api/trips/[tripId]/itinerary/days/[dayId]/items` | `GET`, `POST` | List items or create item (+ auto-create `BudgetItem` if `estimatedCost > 0`) | `requireTripOwnership` | `createItineraryItemSchema` | `ItineraryDay`, `ItineraryItem`, `BudgetItem` | Working (requires DB) |
| `/api/trips/[tripId]/itinerary/days/[dayId]/items/[itemId]` | `PATCH`, `DELETE` | Update/delete itinerary item and sync linked `BudgetItem` | `requireTripOwnership` | `updateItineraryItemSchema` | `ItineraryItem`, `BudgetItem` | Working (requires DB) |
| `/api/trips/[tripId]/budget` | `GET`, `POST` | Compute budget summary or add standalone `BudgetItem` | `requireTripOwnership` | `createBudgetItemSchema` | `Trip`, `BudgetItem` | Working (requires DB) |
| `/api/trips/[tripId]/budget/[itemId]` | `PATCH`, `DELETE` | Update or delete `BudgetItem` | `requireTripOwnership` | `updateBudgetItemSchema` | `BudgetItem` | Working (requires DB) |
| `/api/trips/[tripId]/bookings` | `GET`, `POST` | List or create trip bookings | Supabase `getUser()` | Inline `BookingSchema` | `Trip`, `Booking` | Incomplete (no `PATCH`/`DELETE`, no `requireAuth` user upsert, inconsistent response envelope `{ bookings }` vs `{ data, error }`) |
| `/api/trips/[tripId]/notes` | `GET`, `POST` | List or create trip notes | Supabase `getUser()` | Inline `NoteSchema` | `TravelNote` | Incomplete (no `PATCH`/`DELETE`, doesn't verify trip ownership on `POST`, inconsistent envelope) |
| `/api/trips/[tripId]/packing` | `GET`, `POST` | List or create packing items | Supabase `getUser()` | Inline `PackingSchema` | `Trip`, `PackingItem` | Incomplete (no `PATCH`/`DELETE` to toggle `isPacked`, inconsistent envelope) |
| `/api/trips/[tripId]/share` | `POST`, `DELETE` | Generate/rotate or revoke active `TripShare` token | `requireTripOwnership` | — | `TripShare` | Working (requires DB) |
| `/api/share/[shareToken]` | `GET` | Public read-only itinerary view (redacts notes & costs) | Public | `isValidShareToken` | `TripShare`, `Trip`, `ItineraryDay`, `ItineraryItem` | Working (requires DB) |
| `/api/share/[shareToken]/copy` | `POST` | Clone a shared trip into authenticated user's trips | `requireAuth` | `isValidShareToken` | `TripShare`, `Trip`, `ItineraryDay`, `ItineraryItem` | Working (requires DB) |
| `/api/cities` | `GET` | Search/list cities with cursor pagination | `requireAuth` | `citySearchSchema` | `City` | Working (requires seeded DB) |
| `/api/cities/[cityId]` | `GET` | Fetch city details | `requireAuth` | — | `City` | Working (requires seeded DB) |
| `/api/cities/[cityId]/activities` | `GET` | Search/list activities for a city | `requireAuth` | `activitySearchSchema` | `City`, `Activity` | Working (requires seeded DB) |
| `/api/activities` | `GET` | Global activity search across cities | `requireAuth` | `activitySearchSchema` | `Activity` | Working (requires seeded DB) |
| `/api/saved-destinations` | `GET`, `POST` | List or bookmark saved cities | `requireAuth` | `saveDestinationSchema` | `SavedDestination`, `City` | Working (requires DB) |
| `/api/saved-destinations/[cityId]` | `GET`, `DELETE` | Check or remove saved destination | `requireAuth` | — | `SavedDestination` | Working (requires DB) |
| `/api/ai/assistant` | `POST` | Call Google Gemini (`gemini-2.0-flash`) for travel advice | Supabase `getUser()` | Inline `PromptSchema` | None | Conditional (`503` if `GEMINI_API_KEY` missing; inconsistent envelope) |
| `/api/photos/upload` | `POST` | Upload JPEG/PNG/WebP/HEIC (<=5MB) to Supabase Storage `trip-photos` | `requireAuth` | File type & size check | Supabase Storage | Conditional (requires `trip-photos` bucket in Supabase) |
| `/api/reviews` | `GET`, `POST` | Fetch or submit community place reviews | `GET`: Public; `POST`: `requireAuth` | Inline checks | Supabase `place_reviews` | Conditional (in-memory fallback if `place_reviews` table absent) |

## 2. Backend Consistency & Security Observations
- **Two Error/Response Conventions:** Core routes (`trips`, `budget`, `itinerary`, `cities`, `share`, `users`, `photos`, `reviews`) use `withErrorHandler` + `apiSuccess` (`{ data, error }`), whereas newer routes (`bookings`, `notes`, `packing`, `ai/assistant`) bypass `withErrorHandler` and return raw `{ bookings }`, `{ notes }`, `{ items }`, `{ reply }`.
- **Missing Trip Ownership Check on `POST /api/trips/[tripId]/notes`:** Verifies `user` via Supabase, then inserts `TravelNote` with `tripId: params.tripId` without verifying the user owns that `tripId`.
- **No Rate Limiting:** None of the routes (including `/api/ai/assistant` and `/api/photos/upload`) enforce rate limiting.
