# 11. Missing Features & Prioritized Recommendations

**Analysis Date:** 2026-12-24

## P0 – Critical (Fix Broken Flows & Environment Blockers)
1. **Restore Live Supabase Postgres Connectivity & Run `db:push` + `db:seed`:**
   - *Value:* Unblocks all trip, itinerary, budget, discovery, and profile APIs (`P1001` currently blocks runtime DB operations).
   - *Complexity:* Low (env/network configuration).
2. **Fix `TripHubNav` Tab Routing in `src/app/(dashboard)/trips/[tripId]/page.tsx`:**
   - *Value:* Connects `Map`, `Bookings & Docs`, and `Notes` tabs so no navigation link silently falls back to the wrong view.
   - *Complexity:* Low.
3. **Wire Live Itinerary Activities to `InteractiveTripMap` in `trips/[tripId]/itinerary/page.tsx`:**
   - *Value:* Replaces `activities={[]}` with actual geocoded day items so the split-screen map displays real pins and routes.
   - *Dependencies:* Add `latitude`/`longitude` (and `placeId`) to `ItineraryItem` in `prisma/schema.prisma` (or derive from linked `City`/`Activity`).
   - *Complexity:* Medium.
4. **Fix Security & Cascade Bugs (`POST /notes` ownership check + `Trip.user` `onDelete: Cascade`):**
   - *Value:* Prevents unauthorized note attachment to another user's `tripId` and prevents account deletion failures.
   - *Complexity:* Low.

## P1 – High Priority (Connect Already-Built Modules to Persistence)
5. **Wire `BookingsAndDocsHub`, `PackingChecklist`, `TravelNote`, & `BudgetDashboard` (Group Splits) to Prisma APIs:**
   - *Value:* Moves bookings, documents, packing lists, notes, and Splitwise-style `ExpenseSplit`s from volatile local state / `localStorage` into the existing Prisma models.
   - *Complexity:* Medium.
6. **Persist `PlacePhotoUpload` & `place_reviews` in Prisma:**
   - *Value:* Prevents uploaded photo metadata from disappearing on refresh and removes the volatile in-memory review fallback.
   - *Complexity:* Low–Medium.
7. **Standardize API Error Handling & Remove Legacy `src/pages/` + `Oddo/` Dead Code:**
   - *Value:* Ensures uniform `{ data, error }` JSON envelopes across all 24 API routes and cleans up broken imports.
   - *Complexity:* Low.

## P2 – Medium Priority (Upgrade Intelligence & Collaboration)
8. **Connect `AIPlannerPanel` to `/api/ai/assistant` with Structured JSON Output + Places Grounding:**
   - *Value:* Turns the deterministic offline AI generator into a real Gemini-powered itinerary assistant with one-click "Add to Day".
   - *Complexity:* Medium–High.
9. **Activate `useTripRealtime` & Wire `TripMember` Permissions:**
   - *Value:* Enables true multi-user real-time co-editing and live presence indicators.
   - *Complexity:* Medium.
10. **Live Multi-Currency FX API + Wire `costEstimator.ts` & `urlImport.ts` into UI:**
    - *Value:* Replaces static FX rates in `currencyService.ts` and surfaces pre-trip budget estimates and social URL imports.
    - *Complexity:* Medium.
11. **Install `vitest` & Expand Automated Test Suite:**
    - *Value:* Makes existing `.test.ts` files runnable in CI and adds API route integration tests.
    - *Complexity:* Low.

## P3 – Low Priority (Differentiation)
12. **Admin Dashboard (`/admin`)** to match `User.isAdmin` and `middleware.ts`.
13. **Printable / PDF Luxury Itinerary Export** and **Offline PWA Mode** (Service Worker + IndexedDB).
14. **Email-to-Itinerary Webhook Parsing** for flight/hotel confirmations.
