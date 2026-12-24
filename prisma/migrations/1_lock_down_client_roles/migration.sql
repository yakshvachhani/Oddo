-- Lock app tables away from Supabase client roles (anon, authenticated).
-- All data access goes through Prisma, which connects as `postgres`
-- (BYPASSRLS), so this does not affect the app. Applied manually to the
-- Supabase project on 2026-12-24 (docs/proposals/2026-12-24-db-hardening.sql)
-- and recorded with `prisma migrate resolve --applied`.
-- Guarded so it also runs on plain Postgres where these roles don't exist.

DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', r);
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'postgres') THEN
        EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES    FROM %I', r);
        EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', r);
        EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', r);
      END IF;
    END IF;
  END LOOP;
END $$;

-- Enable RLS with no policies (deny-all for non-bypassing roles).
ALTER TABLE "activities"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "bookings"           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "budget_items"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "cities"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE "expense_splits"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "itinerary_days"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "itinerary_items"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "journal_entries"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "packing_items"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "place_photos"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "place_reviews"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "road_trip_routes"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "saved_destinations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "travel_documents"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "travel_notes"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "trip_members"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "trip_shares"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "trips"              ENABLE ROW LEVEL SECURITY;
ALTER TABLE "users"              ENABLE ROW LEVEL SECURITY;
