-- Master admin panel: account suspension, hidden reviews/cities/activities,
-- and an audit log of every admin action.
--
-- Must be applied BEFORE the matching code is deployed (the code reads the new
-- columns). The previous version of the app keeps working after this runs.
--
-- ADDS:     users.suspended_at; hidden_at on place_reviews, cities, activities;
--           table admin_audit_log and its index; private.is_not_suspended().
-- REPLACES: private.can_join_trip_channel(text) from migration 6, and the three
--           "trip-photos" storage policies from migration 2. Same rules as
--           before, plus "and the account is not suspended".
-- No existing table, column or row is removed or changed.

-- NULL = active / visible
ALTER TABLE "users"         ADD COLUMN "suspended_at" TIMESTAMP(3);
ALTER TABLE "place_reviews" ADD COLUMN "hidden_at"    TIMESTAMP(3);
ALTER TABLE "cities"        ADD COLUMN "hidden_at"    TIMESTAMP(3);
ALTER TABLE "activities"    ADD COLUMN "hidden_at"    TIMESTAMP(3);

-- No foreign keys on purpose: entries must survive when the admin's or the
-- target's own row is later deleted, so the names are copied in.
CREATE TABLE "admin_audit_log" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "actor_email" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "target_label" TEXT NOT NULL,
    "details" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_log_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "admin_audit_log_created_at_idx" ON "admin_audit_log"("created_at");

-- Same lock-down as every other app table: RLS on, no policies, and no
-- grants for the Supabase client roles. Only Prisma (postgres) touches it.
ALTER TABLE "admin_audit_log" ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON TABLE "admin_audit_log" FROM %I', r);
    END IF;
  END LOOP;
END $$;

-- ─── Suspension outside the API ─────────────────────────────────────────────
-- A browser session can reach Realtime and Storage directly, so those checks
-- must know about suspension too. Same pattern as migration 6: SECURITY DEFINER,
-- private schema, empty search_path, plpgsql (created before 'auth' is visible).
CREATE OR REPLACE FUNCTION private.is_not_suspended()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  uid text;
BEGIN
  uid := (SELECT auth.uid())::text;
  IF uid IS NULL THEN
    RETURN false;
  END IF;
  RETURN NOT EXISTS (
    SELECT 1 FROM public.users u WHERE u.id = uid AND u.suspended_at IS NOT NULL
  );
END;
$$;

REVOKE ALL ON FUNCTION private.is_not_suspended() FROM PUBLIC;

-- As in migration 6, plus the suspension check. Replacing keeps its grants.
CREATE OR REPLACE FUNCTION private.can_join_trip_channel(topic text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  uid text;
BEGIN
  IF topic IS NULL OR topic NOT LIKE 'trip:%' THEN
    RETURN false;
  END IF;
  uid := (SELECT auth.uid())::text;
  IF uid IS NULL OR NOT private.is_not_suspended() THEN
    RETURN false;
  END IF;
  RETURN EXISTS (
    SELECT 1
    FROM public.trips t
    WHERE t.id = substr(topic, 6)
      AND (
        t.user_id = uid
        OR EXISTS (
          SELECT 1
          FROM public.trip_members m
          WHERE m.trip_id = t.id
            AND m.user_id = uid
            AND m.status = 'ACCEPTED'
        )
      )
  );
END;
$$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON FUNCTION private.is_not_suspended() FROM anon;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    RETURN;
  END IF;
  GRANT EXECUTE ON FUNCTION private.is_not_suspended() TO authenticated;

  -- trip-photos policies from migration 2, plus the suspension check
  IF to_regclass('storage.objects') IS NULL THEN
    RETURN;
  END IF;

  DROP POLICY IF EXISTS "trip-photos: owners upload to own folder" ON storage.objects;
  DROP POLICY IF EXISTS "trip-photos: owners read own files" ON storage.objects;
  DROP POLICY IF EXISTS "trip-photos: owners delete own files" ON storage.objects;

  CREATE POLICY "trip-photos: owners upload to own folder" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'trip-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
                AND (SELECT private.is_not_suspended()));

  CREATE POLICY "trip-photos: owners read own files" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'trip-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
           AND (SELECT private.is_not_suspended()));

  CREATE POLICY "trip-photos: owners delete own files" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'trip-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
           AND (SELECT private.is_not_suspended()));
END $$;
