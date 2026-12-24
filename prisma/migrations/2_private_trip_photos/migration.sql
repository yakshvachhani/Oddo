-- Photos are private: store only the object path and sign URLs on read.
-- place_photos was empty when this ran (the bucket did not exist yet).
ALTER TABLE "place_photos" DROP COLUMN "url";

-- Supabase Storage: private trip-photos bucket with per-user folder policies.
-- Objects are written as "<auth.uid()>/<tripId|general>/<file>" by the API
-- using the caller's session, so policies pin every action to the caller's
-- own top-level folder. Skipped on plain Postgres (no storage schema).
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NULL OR to_regclass('storage.objects') IS NULL THEN
    RAISE NOTICE 'storage schema not present; skipping trip-photos bucket setup';
    RETURN;
  END IF;

  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES ('trip-photos', 'trip-photos', false, 5242880,
          ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
  ON CONFLICT (id) DO UPDATE
    SET public = false,
        file_size_limit = EXCLUDED.file_size_limit,
        allowed_mime_types = EXCLUDED.allowed_mime_types;

  DROP POLICY IF EXISTS "trip-photos: owners upload to own folder" ON storage.objects;
  DROP POLICY IF EXISTS "trip-photos: owners read own files" ON storage.objects;
  DROP POLICY IF EXISTS "trip-photos: owners delete own files" ON storage.objects;

  CREATE POLICY "trip-photos: owners upload to own folder" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'trip-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

  CREATE POLICY "trip-photos: owners read own files" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'trip-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

  CREATE POLICY "trip-photos: owners delete own files" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'trip-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
END $$;
