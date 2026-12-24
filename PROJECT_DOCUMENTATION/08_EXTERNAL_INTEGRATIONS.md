# 08. External Integrations

**Analysis Date:** 2026-12-24

| Integration | Purpose | Configuration Location | Usage Location | Operational Status | Credentials Required | Risks / Notes |
|---|---|---|---|---|---|---|
| **Supabase Auth** | Email/password, Google & Apple OAuth, password reset, session cookies | `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) | `src/lib/supabase/client.ts`, `server.ts`, `src/middleware.ts`, `src/lib/api/auth.ts`, `src/app/auth/callback/route.ts` | **Configured in code** | Public URL + Anon Key (+ OAuth provider setup in Supabase Dashboard) | Google/Apple OAuth require manual provider activation in Supabase Dashboard |
| **Supabase PostgreSQL + Prisma** | Primary relational database (`17` models) | `.env.local` (`DATABASE_URL`, `DIRECT_URL`), `prisma/schema.prisma` | `src/lib/prisma.ts`, all `src/app/api/**` routes | **Blocked (`P1001`)** in current environment | DB password in `.env.local` | Outbound port `5432`/`6543` to `aws-0-eu-west-1.pooler.supabase.com` failed in tests |
| **Supabase Storage** | Store uploaded user place photos | `trip-photos` bucket (expected in Supabase) | `src/app/api/photos/upload/route.ts` | **Conditional** | Supabase session + Storage bucket | Fails with 500 if `trip-photos` bucket is not created in Supabase Dashboard |
| **Supabase Realtime** | Live presence & `itinerary_items` change events | `src/lib/supabase/client.ts` | `src/hooks/useTripRealtime.ts` | **Unwired** | Same as Supabase Auth | Hook exists but is not mounted in any page |
| **Google Gemini API** | AI travel concierge text responses | `.env.local` (`GEMINI_API_KEY`) | `src/app/api/ai/assistant/route.ts` | **Conditional** | `GEMINI_API_KEY` | Returns `503` if key is missing; `AIPlannerPanel.tsx` does not call this route |
| **OpenAI-Compatible Proxy (Optional)** | Optional AI itinerary JSON generation | `NEXT_PUBLIC_AI_PLANNER_URL` | `src/services/aiPlannerService.ts` | **Fallback mode** | Optional URL | Falls back to deterministic offline itinerary generator |
| **OpenStreetMap Tiles & Nominatim** | Map tiles (`tile.openstreetmap.org`) & optional geocoding | Hardcoded URLs | `src/features/maps/InteractiveTripMap.tsx`, `src/services/placesService.ts` | **Operational (with offline SVG fallback)** | None | Subject to OSM tile usage policy in high-traffic production |
| **Google Fonts** | `Cormorant Garamond` & `Plus Jakarta Sans` typography | `src/app/globals.css` (`@import url(...)`) | Global CSS | **Operational** | None | External CSS fetch on page load |
| **Unsplash Images** | Seeded city/activity images & `next.config.js` remotePattern | `next.config.js`, `prisma/seed.ts`, `placesService.ts` | Seed data & city cards | **Seed/Config** | None | Remote images depend on Unsplash URLs remaining valid |
| **FX Currency Rates** | Multi-currency conversion | `src/services/currencyService.ts` | `BudgetDashboard.tsx` | **Mocked / Static** | None | Hardcoded `EXCHANGE_RATES_TO_USD` object; no live FX API |
