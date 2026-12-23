-- Feature 7: Collaborative Trip Members & Tokenized Invites
-- Non-destructive additive migration; preserves Trip.user_id as canonical owner.

-- CreateTable
CREATE TABLE IF NOT EXISTS "trip_members" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'EDITOR',
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trip_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "trip_invites" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "invited_by_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'EDITOR',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accepted_at" TIMESTAMP(3),

    CONSTRAINT "trip_invites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "trip_members_user_id_idx" ON "trip_members"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "trip_members_trip_id_user_id_key" ON "trip_members"("trip_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "trip_invites_token_key" ON "trip_invites"("token");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "trip_invites_trip_id_status_idx" ON "trip_invites"("trip_id", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "trip_invites_email_status_idx" ON "trip_invites"("email", "status");

-- AddForeignKey (idempotent guards)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trip_members_trip_id_fkey') THEN
        ALTER TABLE "trip_members" ADD CONSTRAINT "trip_members_trip_id_fkey"
            FOREIGN KEY ("trip_id") REFERENCES "trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trip_members_user_id_fkey') THEN
        ALTER TABLE "trip_members" ADD CONSTRAINT "trip_members_user_id_fkey"
            FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trip_invites_trip_id_fkey') THEN
        ALTER TABLE "trip_invites" ADD CONSTRAINT "trip_invites_trip_id_fkey"
            FOREIGN KEY ("trip_id") REFERENCES "trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trip_invites_invited_by_id_fkey') THEN
        ALTER TABLE "trip_invites" ADD CONSTRAINT "trip_invites_invited_by_id_fkey"
            FOREIGN KEY ("invited_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
