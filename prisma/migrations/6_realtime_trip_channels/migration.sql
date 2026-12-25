-- Realtime co-editing: who may join a trip's private channel, plus the
-- updated_at columns the "someone else changed this" check needs.
--
-- NOT applied to Supabase until the owner approves it.
--
-- Design (docs/design-realtime-coediting.md):
--   * One private channel per trip, topic 'trip:<tripId>'.
--   * Members may LISTEN (broadcast + presence) and announce their own PRESENCE.
--   * There is deliberately NO insert policy for 'broadcast': browsers cannot
--     send broadcasts; only the server (service role, bypasses RLS) does.
--   * The membership check is a SECURITY DEFINER function in a private schema
--     with an empty search_path. The app tables have RLS on and no grants for
--     'authenticated', so a policy reading them directly would fail closed.
--
-- The Realtime policies are created only when the Supabase 'realtime' schema
-- and the 'authenticated' role exist, so this migration also runs on a plain
-- Postgres (the local test database). Do not ALTER TABLE realtime.messages
-- here: RLS is already enabled and Supabase owns that table.

-- ─── updated_at for optimistic concurrency (itinerary days, bookings) ───────
ALTER TABLE "itinerary_days" ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "bookings"       ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- ─── Membership check for channel topics ────────────────────────────────────
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;

-- plpgsql, so it can be created before 'auth' is visible (local Postgres) and
-- every object is schema-qualified because search_path is empty.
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
  IF uid IS NULL THEN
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

REVOKE ALL ON FUNCTION private.can_join_trip_channel(text) FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON SCHEMA private FROM anon;
    REVOKE ALL ON FUNCTION private.can_join_trip_channel(text) FROM anon;
  END IF;

  -- Only 'authenticated' may call it
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    GRANT USAGE ON SCHEMA private TO authenticated;
    GRANT EXECUTE ON FUNCTION private.can_join_trip_channel(text) TO authenticated;
  END IF;

  -- ─── Realtime policies (Supabase only) ────────────────────────────────────
  IF to_regclass('realtime.messages') IS NOT NULL
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN

    DROP POLICY IF EXISTS "trip members can listen" ON realtime.messages;
    CREATE POLICY "trip members can listen"
      ON realtime.messages FOR SELECT TO authenticated
      USING (
        realtime.messages.extension IN ('broadcast', 'presence')
        AND private.can_join_trip_channel((SELECT realtime.topic()))
      );

    DROP POLICY IF EXISTS "trip members can track presence" ON realtime.messages;
    CREATE POLICY "trip members can track presence"
      ON realtime.messages FOR INSERT TO authenticated
      WITH CHECK (
        realtime.messages.extension = 'presence'
        AND private.can_join_trip_channel((SELECT realtime.topic()))
      );
  END IF;
END
$$;
