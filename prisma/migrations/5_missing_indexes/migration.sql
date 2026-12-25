-- Indexes for foreign keys that had none (Postgres does not create them
-- automatically). Each one speeds up "all rows of this trip/user" reads and
-- the cascade delete of the parent. Foreign keys that already have an index
-- starting with the same column are left alone (e.g. itinerary_days.trip_id
-- is covered by the (trip_id, day_number) unique index).
-- Not added on purpose: city_id and activity_id on the small, rarely deleted
-- reference tables.

-- CreateIndex
CREATE INDEX "trips_user_id_idx" ON "trips"("user_id");

-- CreateIndex
CREATE INDEX "itinerary_items_day_id_idx" ON "itinerary_items"("day_id");

-- CreateIndex
CREATE INDEX "budget_items_trip_id_idx" ON "budget_items"("trip_id");

-- CreateIndex
CREATE INDEX "trip_shares_trip_id_idx" ON "trip_shares"("trip_id");

-- CreateIndex
CREATE INDEX "expense_splits_budget_item_id_idx" ON "expense_splits"("budget_item_id");

-- CreateIndex
CREATE INDEX "place_reviews_user_id_idx" ON "place_reviews"("user_id");

-- CreateIndex
CREATE INDEX "travel_notes_trip_id_user_id_idx" ON "travel_notes"("trip_id", "user_id");
