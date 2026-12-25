# Realtime co-editing: design and status

**Status:** approved, implemented on branch `feature/p4-email-offline`, and migration `6_realtime_trip_channels` **applied to Supabase** (`2026-12-25`).

Goal: when someone saves a change to a trip, other members who have it open see
it within a second or two. Uses the Supabase Realtime that already comes with the
project. No new service, no new key (the server-only service-role key already exists).

## Principles
1. **Realtime carries a nudge, never data.** A message is exactly `{ "v": 1, "scope": "trip" | "itinerary" | "budget" | "bookings" | "members" | "packing" | "journal" }`, nothing else (no ids, no names, no "who"). Clients react by re-fetching through our own API, which does the normal role checks and field filtering (viewers still get no booking codes, etc.).
2. **Private channels only**, one per trip: topic `trip:<tripId>`. Joining needs a Supabase session *and* membership of that trip.
3. **Only the server broadcasts.** Browsers may join, listen and track presence; they may not send broadcast messages (so nobody can spam or spoof "changed" events).
4. **Presence sends only the account id** (plus `editing: <itemId>` while an activity is open for editing). No names, no emails. Names are looked up from our own members API, and any id that is not a *current accepted member* of the trip is ignored. The presence key is a random per-tab id. Private notes and documents never send a nudge.

## Flow
```
Editor saves ──► our API (checks role, writes DB) ──► server sends nudge to trip:<id> (best effort)
                                                          │
Other members' browsers ◄── Realtime (private channel) ◄─┘
      └─► SWR mutate() on the relevant keys ──► our API (role-checked data)
```
The nudge is sent after the DB write succeeds, with a short timeout (1.5 s). If it fails
the write is still a success; nothing waits on Realtime. Nudges for the same trip are
coalesced (max one per scope per second) to stay well inside message limits.

## Who may join: the SQL (migration `6_realtime_trip_channels`, as written; the block below is the design sketch, the migration file is the source of truth)
Our tables have RLS on and **no** grants for `authenticated`, so a policy that reads
`trips` directly would fail closed. The check therefore lives in a `SECURITY DEFINER`
function in a private schema that only `authenticated` can execute; no table grants are added.
Types: our ids are `text`, `auth.uid()` is `uuid`, so it is cast.

```sql
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated;

-- topic looks like 'trip:<tripId>'
CREATE OR REPLACE FUNCTION private.can_join_trip_channel(topic text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trips t
    WHERE 'trip:' || t.id = topic
      AND (
        t.user_id = (SELECT auth.uid())::text
        OR EXISTS (
          SELECT 1 FROM public.trip_members m
          WHERE m.trip_id = t.id
            AND m.user_id = (SELECT auth.uid())::text
            AND m.status = 'ACCEPTED'
        )
      )
  );
$$;
REVOKE ALL ON FUNCTION private.can_join_trip_channel(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_join_trip_channel(text) TO authenticated;

-- Listen (broadcast) and see who is present
CREATE POLICY "trip members can listen"
  ON realtime.messages FOR SELECT TO authenticated
  USING (
    realtime.messages.extension IN ('broadcast', 'presence')
    AND private.can_join_trip_channel((SELECT realtime.topic()))
  );

-- Announce own presence only. There is deliberately NO insert policy for 'broadcast'.
CREATE POLICY "trip members can track presence"
  ON realtime.messages FOR INSERT TO authenticated
  WITH CHECK (
    realtime.messages.extension = 'presence'
    AND private.can_join_trip_channel((SELECT realtime.topic()))
  );
```
Differences in the real migration: the function is `plpgsql` and returns false for a null topic, a topic
not starting `trip:` and a missing `auth.uid()`; policies and grants are created only if the `realtime`
schema and the `authenticated` role exist (so the same migration runs on the plain local test database);
it does **not** run `ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY` (Supabase owns that table; the
statement fails with 42501 and would abort the migration). It also adds `updated_at` to `itinerary_days` and
`bookings` so day and booking edits can use the conflict check.

Client: `supabase.channel('trip:' + tripId, { config: { private: true } })` after `realtime.setAuth()`. `anon` gets nothing.
The server sends with the service-role key through the documented single-message REST endpoint
(`POST /realtime/v1/api/broadcast/trip:<id>/events/changed?private=true`), 1.5 s timeout, never awaited by the write.
(The batch endpoint's per-message `private` flag is not documented, so it is not used.)

The old `src/hooks/useTripRealtime.ts` was unused and unsafe by this design (public
channel, anyone logged in can join `trip-room:<id>`, presence has user ids, `postgres_changes`
on a table). It has been deleted and replaced by `src/lib/realtime/useTripChannel.ts`.

## Removed members with an open connection
Realtime checks the policy when a channel is joined and again when the connection's access
token is refreshed; it does **not** drop sockets when our `trip_members` row changes. So:
- On remove / role change / leave, the server sends `scope: "members"` on the trip channel. Every
  client re-fetches; the removed person's fetch returns 404, and the app then leaves the channel
  and deletes any offline copy (already implemented by the offline sync).
- A tampered client that ignores that could keep receiving contentless nudges and the presence
  list (account ids only) until its token refreshes (default about 1 hour; the JWT lifetime is a project
  setting I would check) or it reconnects, at which point the policy denies the join. No trip data is
  ever in a message, and every API call is refused immediately. If that window is too long, the
  options are a shorter JWT lifetime (project-wide) or rotating the topic with a per-trip
  `realtime_epoch` that changes on every removal (small extra column; clients re-join the new topic).
  I recommend starting without the epoch.

## Two people editing the same item
Everyone sees the other's change quickly, but two saves can still collide, so:
- **Optimistic check:** trip, itinerary item, day, booking and note PATCH accept `ifUpdatedAt` (the
  `updated_at` the form was opened on). The check and the write are one atomic `UPDATE ... WHERE updated_at = ?`.
  A mismatch returns **409** with header `X-Error-Code: EDIT_CONFLICT` and nothing is saved. Every edit form
  (trip details, activity, day note/city, booking) sends it. On a conflict the form stays open with the user's
  text and shows: "Someone else changed this while you were editing. Your changes have not been saved and your
  text is still here." with **Overwrite with mine** (re-sends without `ifUpdatedAt`) and **Discard mine and see
  theirs**. Without the field the behaviour is last-write-wins, so old clients keep working. One-click toggles
  (paid, settled, pinned, packed) and drag-reorder are not forms and stay last-write-wins.
- **Soft locks, informational only:** presence carries `editing: <itemId>`, so the card shows
  "Alex is editing". It never blocks saving.
- No operational transforms or CRDTs; field-level text merging is out of scope.

## When Realtime is down or blocked
Everything works as it does now. The hook reports `status`; when it is not `SUBSCRIBED` the
page shows a small "Live updates paused" note and SWR falls back to refetching every 30 s while the
tab is visible (and on focus, which it already does). Reconnects use the client's built-in backoff, and
a successful reconnect triggers one refetch to catch anything missed. Saves never depend on Realtime.

## Free plan limits
**2 million Realtime messages per billing cycle**, 200 concurrent connections, 100 messages per second,
100 joins per second, 100 channels per connection, **20 presence messages per second**, and 256 KB broadcast payload.
For a trip with 4 members: one connection per open tab, and about one nudge per save (coalesced to at most one per
scope per second). Presence is only sent on join, leave, and when an activity editor opens or closes, and the hook
leaves the channel after 5 minutes in a hidden tab—keeping usage far below both the 200-connection ceiling and the
2 million message billing-cycle quota. No paid tier is needed; if a limit were hit, clients fall back to polling.

## Turning it on (manual steps, after you approve migration 6)
1. Apply migration 6 to Supabase (`npm run db:migrate:deploy`, only after your approval).
2. **Supabase dashboard > Realtime settings: turn OFF "Allow public access".** If it stays on, private channels
   are not enforced and the policies above do nothing. This is a dashboard setting, not SQL.
3. Keep the project's JWT expiry short. Policies are evaluated when a channel is joined and again when a new token
   is sent; a removed member keeps receiving contentless nudges until their token refreshes or they reconnect.
4. The server needs `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (both already configured). Without
   them, nudges are silently skipped and everything works by polling.

## Known residual risks
- A member's browser could announce someone else's account id in presence (a policy cannot validate the payload).
  Impact: it shows the name of a current member who is not really there. Non-members and removed members are ignored.
- Revoked members keep receiving contentless nudges until their token refreshes (see above); their API calls fail at once.

## What was built, and how it was tested
- Migration `6_realtime_trip_channels`; `src/lib/realtime/{notify,presence,keys,useTripChannel}.ts`; `src/components/trips/TripLive.tsx` (provider and status bar, mounted on the trip hub, itinerary, calendar and budget pages); `src/lib/trips/concurrency.ts` and the conflict UI.
- `tests/integration/realtimePolicy.test.ts`: applies **all migrations** to a scratch database that has stand-in `auth` and `realtime` schemas and the `anon` / `authenticated` roles, then checks owner / editor / viewer / pending / removed / outsider / anon / no-claims / other-trip / malformed topics for SELECT and INSERT, the function's attributes and grants, and that no broadcast insert policy exists.
- `tests/integration/concurrency.test.ts` (409 paths, atomic race) and `tests/integration/realtimeNotify.test.ts` (payload, scope, coalescing, failures never break a write).

**Live Supabase Realtime verification (`2026-12-25`, throwaway users & trip, cleaned up afterward):**
- **Private channel joins (`trip:<tripId>`):** Owner, editor, and viewer reached `SUBSCRIBED`; pending, removed, outsider, and anon key were all rejected with `CHANNEL_ERROR: Unauthorized`.
- **Saved API write & payload:** `POST /api/trips/[tripId]/itinerary/days/[dayId]/items` (`201`) delivered `{ scope: "itinerary", v: 1 }` to both editor and viewer with zero trip data.
- **Browser broadcast blocking:** `channel.send(...)` from an owner browser socket did not deliver any broadcast to the viewer socket (`viewerReceivedSpoofed: false`).
- **Removed member:** `GET /api/trips/[tripId]` returned `404` immediately after `DELETE /api/trips/[tripId]/members/[memberId]`. The open channel received `{ scope: "members", v: 1 }` (triggering client teardown in `TripLiveProvider`); when ignored by a raw socket, the channel stayed `joined` across a post-removal nudge until `realtime.setAuth()` on token refresh (project JWT TTL measured at `3600` s), which immediately transitioned the channel to `closed`, and re-joining was rejected with `CHANNEL_ERROR`.
- **Public (`private: false`) channel check:** Still returned `SUBSCRIBED` during the `2026-12-25` run, indicating "Allow public access" in the hosted Realtime settings had not yet taken effect / been saved in the Supabase dashboard.
