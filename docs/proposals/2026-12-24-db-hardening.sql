-- ============================================================
-- STATUS (2026-12-24): APPROVED AND APPLIED.
--   * Sections 1-2 (grants, default privileges, RLS) were run as-is against
--     Supabase, then recorded as migration 1_lock_down_client_roles.
--   * Section 3 (bucket) was applied as the PRIVATE variant via migration
--     2_private_trip_photos (path-only storage + server-side signed URLs).
-- Kept for the record; prisma/migrations is the source of truth now.
--
-- Finding: RLS is disabled on all 19 public tables, and both `anon` and
-- `authenticated` hold SELECT/INSERT/UPDATE/DELETE/TRUNCATE on every one.
-- Default privileges grant the same on future tables. With the public anon
-- key (shipped to browsers), PostgREST at /rest/v1/<table> can read and
-- modify all app data, bypassing every API-route check. Verified read-only:
-- HEAD /rest/v1/cities with the anon key returns Content-Range 0-14/15.
--
-- Why this is safe for the app:
--   * No app code uses the Supabase Data API (.from('<table>')); only auth
--     and storage. All data access goes through Prisma.
--   * Prisma connects as `postgres`, which has BYPASSRLS, so RLS does not
--     affect it.
--   * There are no triggers on auth.users and no functions in `public`.
-- ============================================================

BEGIN;

-- 1) Remove Data API access to app tables for client roles.
REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;

-- ...and for tables Prisma creates later (owner: postgres).
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES    FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
-- Note: supabase_admin also has default privileges granting anon/authenticated.
-- Objects created by supabase_admin in `public` (rare) would still get grants;
-- changing those needs the supabase_admin role (dashboard/support).

-- 2) Defence in depth: enable RLS with no policies (= deny for client roles).
ALTER TABLE public.activities         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_items       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cities             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_splits     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itinerary_days     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itinerary_items    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packing_items      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.place_photos       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.place_reviews      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.road_trip_routes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_destinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_documents   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_notes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_members       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_shares        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users              ENABLE ROW LEVEL SECURITY;

COMMIT;

-- Verify afterwards (expect 401/permission errors, not 200):
--   curl -I -H "apikey: $ANON" -H "Authorization: Bearer $ANON" \
--        "$SUPABASE_URL/rest/v1/cities?select=id"

-- ============================================================
-- 3) trip-photos bucket — PROPOSAL, NOT CREATED. The bucket does not exist
--    today (storage.buckets is empty), so /api/photos/upload returns 500.
--
-- Recommended: PRIVATE bucket + signed URLs (personal travel photos).
-- Requires a small code change: store the path and return signed URLs from
-- GET /api/photos instead of getPublicUrl(). Uploads run with the user's
-- session, so the INSERT policy pins objects to the caller's folder.
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('trip-photos', 'trip-photos', false, 5242880,
--         ARRAY['image/jpeg','image/png','image/webp','image/heic']);
--
-- CREATE POLICY "trip-photos: owners upload to own folder" ON storage.objects
--   FOR INSERT TO authenticated
--   WITH CHECK (bucket_id = 'trip-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
-- CREATE POLICY "trip-photos: owners read own files" ON storage.objects
--   FOR SELECT TO authenticated
--   USING (bucket_id = 'trip-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
-- CREATE POLICY "trip-photos: owners delete own files" ON storage.objects
--   FOR DELETE TO authenticated
--   USING (bucket_id = 'trip-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
--
-- Alternative (works with current code, weaker privacy): public = true and
-- only the INSERT/DELETE policies above; anyone with a URL can view a photo.
