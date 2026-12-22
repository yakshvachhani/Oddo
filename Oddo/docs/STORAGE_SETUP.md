# Supabase Storage Setup (Avatars & Trip Covers)

Feature 8 uploads user avatars and trip cover images to two Supabase Storage buckets:
- `avatars` (user profile pictures, stored under `{userId}/...`)
- `trip-covers` (trip hero banners, stored under `{tripId}/...`)

Run the following SQL in **Supabase Dashboard → SQL Editor** once:

```sql
-- 1. Create buckets (public read for rendered images, 5 MB limit, image MIME types only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('trip-covers', 'trip-covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 2. Public read policies
create policy "Public read avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Public read trip covers"
  on storage.objects for select
  using (bucket_id = 'trip-covers');

-- 3. Authenticated user can only write/delete their own avatar folder
create policy "Users upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Note: Trip cover writes go through the authenticated Next.js API routes
-- (/api/trips/[tripId]/cover), which enforce requireTripAccess(tripId, 'EDITOR')
-- and use SUPABASE_SERVICE_ROLE_KEY server-side.
```

## Required Environment Variables

In `Oddo/.env` (and `.env.local` if running `npm run db:*` scripts):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only — never expose to the browser)
