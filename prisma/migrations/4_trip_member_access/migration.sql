-- Trip members become real, account-linked collaborators with invite state.
-- Existing rows were a plain name list: they become PENDING with no user and
-- no token, i.e. they get NO access until the owner sends an invite link and
-- the person accepts it with a verified, matching email.
ALTER TABLE "trip_members"
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "user_id" TEXT,
  ADD COLUMN "invited_by_id" TEXT,
  ADD COLUMN "invite_token_hash" TEXT,
  ADD COLUMN "invite_expires_at" TIMESTAMP(3),
  ADD COLUMN "accepted_at" TIMESTAMP(3),
  ADD COLUMN "removed_at" TIMESTAMP(3);

CREATE UNIQUE INDEX "trip_members_invite_token_hash_key" ON "trip_members"("invite_token_hash");
CREATE INDEX "trip_members_user_id_status_idx" ON "trip_members"("user_id", "status");

ALTER TABLE "trip_members"
  ADD CONSTRAINT "trip_members_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
