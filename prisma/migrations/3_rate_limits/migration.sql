-- Per-user fixed-window rate-limit counters (AI assistant, photo uploads).
-- Lives in Postgres so every server instance shares the same counts.
CREATE TABLE "rate_limits" (
    "key" TEXT NOT NULL,
    "window_start" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("key","window_start")
);

CREATE INDEX "rate_limits_window_start_idx" ON "rate_limits"("window_start");

-- Same lock-down as every other app table: RLS on, no policies, and no
-- grants for the Supabase client roles. Only Prisma (postgres) touches it.
ALTER TABLE "rate_limits" ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON TABLE "rate_limits" FROM %I', r);
    END IF;
  END LOOP;
END $$;
