# 10. Technical Health & Security

**Analysis Date:** 2026-12-24

## 1. Automated Verification Results (Observed)
- **TypeScript (`npm run type-check` / `tsc --noEmit`):** **PASSED** (0 errors). Note: `tsconfig.json` excludes `"Oddo"` and `"**/*.test.ts"`.
- **ESLint (`npm run lint` / `next lint`):** **PASSED** (`✔ No ESLint warnings or errors`).
- **Prisma Validation (`npm run db:validate`):** **PASSED** (`prisma/schema.prisma` is valid).
- **Database Connectivity (`prisma db pull --print`):** **FAILED** (`Error: P1001 — Can't reach database server at aws-0-eu-west-1.pooler.supabase.com:5432`).
- **Unit Tests:** **NOT EXECUTABLE AS CONFIGURED** — `src/features/itinerary/itineraryUtils.test.ts` and `src/features/maps/routeOptimizer.test.ts` import `vitest`, but `vitest` is not listed in `package.json` and there is no `test` script.

## 2. Package & Dependency Health (`package.json`)
- Core stack (`next@14.2.29`, `react@18.3.1`, `@prisma/client@6.8.2`, `@supabase/ssr@0.6.1`, `zod@3.25.67`, `swr@2.3.3`) is modern and consistent.
- `supabase` CLI is installed as a `devDependency`.
- Unused/missing test runner: `vitest` is imported in 2 test files without being declared in `devDependencies`.

## 3. Security Analysis
- **Strengths:**
  - `src/middleware.ts` enforces Supabase session validation on protected routes (`/dashboard`, `/trips`, `/discover`, `/profile`, `/admin`).
  - `requireAuth` and `requireTripOwnership` derive `userId` strictly from the Supabase session cookie, never from request bodies.
  - `GET /api/share/[shareToken]` properly strips private `notes`, `estimatedCost`, and `totalBudget` from public responses.
  - `auth/callback/route.ts` validates that `next` starts with `/` to prevent open redirects.
  - `SUPABASE_SERVICE_ROLE_KEY` is only referenced in server-only `createSupabaseAdminClient()` (`src/lib/supabase/server.ts`), never in client bundles.
- **Weaknesses:**
  1. **Missing Ownership Check on `POST /api/trips/[tripId]/notes`:** Does not verify that `params.tripId` belongs to `user.id` before inserting a `TravelNote`.
  2. **Inconsistent Auth Helpers:** `bookings`, `notes`, `packing`, and `ai/assistant` bypass `requireAuth`/`requireTripOwnership` and use raw `supabase.auth.getUser()`, skipping the Prisma `User` upsert safeguard.
  3. **No Rate Limiting:** `/api/ai/assistant` (calls paid Gemini API) and `/api/photos/upload` (uploads up to 5MB files) have no rate limiting.
  4. **No Tracked RLS Policies:** Supabase Row-Level Security SQL policies are not stored in `supabase/` migrations (security relies entirely on Next.js API route checks).

## 4. Code Quality, Dead Code & Performance Issues
- **Dead / Broken Legacy Files:** `src/pages/TripFinanceAndDocsPage.tsx` (imports non-existent `../../Oddo/src/pages/TripPlannerPage`), `src/pages/_app.tsx`, and the `Oddo/` directory.
- **Tailwind Class Typos:** Invalid classes such as `bg-[#F8F6F1]0/10` (`discover/page.tsx`), `bg-[#879786]/150/20` (`trips/[tripId]/page.tsx`), and `bg-[#C6A66B]/150` (`BudgetSummary.tsx`) caused by earlier string replacements.
- **Database Cascade Risk:** `User.delete` in `/api/users/me` may fail if user owns `Trip` rows without `onDelete: Cascade`.
- **Console Logging:** `withErrorHandler` logs errors to `console.error`, and Prisma logs queries in development.
