# Realtime co-editing: design (not implemented, awaiting approval)

Goal: when someone saves a change to a trip, other members who have it open see
it within a second or two. Uses the Supabase Realtime that already comes with the
project. No new service, no new key (the server-only service-role key already exists).

## Principles
1. **Realtime carries a nudge, never data.** A message is `{ "v": 1, "scope": "itinerary" | "budget" | "bookings" | "members" | "trip", "by": "<opaque session id>" }`. Clients react by re-fetching through our own API, which does the normal role checks and field filtering (viewers still get no booking codes, etc.).
2. **Private channels only**, one per trip: topic `trip:<tripId>`. Joining needs a Supabase session *and* membership of that trip.
3. **Only the server broadcasts.** Browsers may join, listen and track presence; they may not send broadcast messages (so nobody can spam or spoof "changed" events).
4. **Presence shows display names only**, never emails or user ids. The payload is `{ name, editing?: <itemId> }`; the presence key is a random per-tab id.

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

## Who may join: the exact SQL (would be migration `6_realtime_trip_channels`)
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
Client: `supabase.channel('trip:' + tripId, { config: { private: true } })`. `anon` gets nothing.
The server sends with the service-role key (which bypasses these policies), either via the
Realtime HTTP broadcast endpoint or `supabase-js` server-side. I would confirm which of
the two the current hosted version supports before writing code.

The existing `src/hooks/useTripRealtime.ts` is unused and unsafe by this design (public
channel, anyone logged in can join `trip-room:<id>`, presence has user ids, `postgres_changes`
on a table). It would be replaced, not extended.

## Removed members with an open connection
Realtime checks the policy when a channel is joined and again when the connection's access
token is refreshed; it does **not** drop sockets when our `trip_members` row changes. So:
- On remove / role change / leave, the server sends `scope: "members"` on the trip channel. Every
  client re-fetches; the removed person's fetch returns 404, and the app then leaves the channel
  and deletes any offline copy (already implemented by the offline sync).
- A tampered client that ignores that could keep receiving contentless nudges and the presence
  list (display names) until its token refreshes (default about 1 hour; the JWT lifetime is a project
  setting I would check) or it reconnects, at which point the policy denies the join. No trip data is
  ever in a message, and every API call is refused immediately. If that window is too long, the
  options are a shorter JWT lifetime (project-wide) or rotating the topic with a per-trip
  `realtime_epoch` that changes on every removal (small extra column; clients re-join the new topic).
  I recommend starting without the epoch.

## Two people editing the same item
Everyone sees the other's change quickly, but two saves can still collide, so:
- **Optimistic check:** item/day/booking PATCH accepts `ifUpdatedAt` (the `updated_at` the client
  last saw). Mismatch returns **409** with the current version; the UI shows "Alex changed this
  while you were editing" with *Use theirs* / *Keep mine*. Without the field the behaviour is
  unchanged (last write wins), so old clients keep working.
- **Soft locks, informational only:** presence carries `editing: <itemId>`, so the card shows
  "Alex is editing". It never blocks saving.
- No operational transforms or CRDTs; field-level text merging is out of scope.

## When Realtime is down or blocked
Everything works as it does now. The hook reports `status`; when it is not `SUBSCRIBED` the
page shows a small "Live updates paused" note and SWR falls back to refetching every 30 s while the
tab is visible (and on focus, which it already does). Reconnects use the client's built-in backoff, and
a successful reconnect triggers one refetch to catch anything missed. Saves never depend on Realtime.

## Free plan limits
From memory, **to be verified on Supabase's Realtime limits page before approval**: roughly 200
concurrent connections, 100 messages per second, 100 joins per second, 2 million messages a month,
small message size cap. For a trip with 4 members editing: one connection per open tab, and about one
nudge per save (coalesced to at most 1 per second per scope), so a busy hour is a few hundred messages;
the monthly cap is not close for a small user base. The practical limit is 200 simultaneous open tabs. The
hook should join only while a trip page is visible (leave on tab hidden after 5 minutes) to save connections.
No paid tier is needed; if the cap were reached, clients fall back to polling as above.

## Work breakdown (after approval)
1. Migration `6_realtime_trip_channels` (the SQL above); apply locally; test the policy with `SET ROLE authenticated` and a fake `request.jwt.claims` for owner / editor / viewer / pending / removed / outsider / anon. Supabase only after your approval.
2. `src/lib/realtime/notify.ts` (server): coalesced, time-boxed broadcast, called from the write routes.
3. `useTripChannel` hook (join, presence with names, status, fallback polling) replacing `useTripRealtime`.
4. `ifUpdatedAt` conflict handling on item, day, booking and budget PATCH, plus the conflict UI.
5. Tests: policy SQL per role; notify never blocks or fails a write; payload contains no data/emails; 409 path; removed member's refetch returns 404.

Not covered by tests I can run here: a real Realtime server (the local test database has no `realtime` schema), real browsers and sockets, and the hosted limits.
