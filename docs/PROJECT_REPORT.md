# GlobeTrotter – project report

## Problem

Planning a multi-city trip usually spreads dates, activities, costs, bookings and packing across several apps and chat threads, and keeping a group in step is harder still.

## Goal

One web application, usable on a phone, where a person or group can plan a trip, keep track of money and bookings, and take the plan with them.

## What was built

- Accounts with email and password, with optional Google and Apple sign-in
- Trips with a day-by-day itinerary, map, calendar, timeline and `.ics` export
- Budget tracking and expense splitting
- Bookings, document links, packing list, notes, journal and photos
- AI planner with a fallback that works without a key
- Owner, editor and viewer roles, invite links and live updates
- Public sharing, printing and an opt-in offline copy
- City and activity discovery, saved destinations and reviews
- An admin panel with suspension, moderation and an audit log

## Approach

The work was split into feature branches, starting on 22 August 2026. The app is a single Next.js project: pages and API together, Prisma for data, and Supabase for sign-in, files and live messages. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Key decisions

| Decision | Reason | Trade-off |
|---|---|---|
| All data access through the server | One place to enforce roles | The browser can't query tables directly |
| Live messages carry no data | Nothing private can leak through them | Each change causes a re-fetch |
| Invite links instead of email | No email service needed | The owner sends the link |
| Rate limits stored in Postgres | No extra service | Fixed windows allow short bursts |
| Suspend rather than delete users | Reversible, and trips are kept | Data stays stored |

## Testing

At the time of writing: 129 unit tests and 832 integration tests pass, and 1 integration test is skipped unless a Gemini key is set. Type-check, lint and the production build pass. The integration tests run route handlers and database policies against a real local Postgres, with sign-in stubbed. Photo upload, live updates and suspension were also checked once against the real Supabase project.

There are no automated browser tests, and no formal user study or load test.

## Limitations

- Currency rates are fixed estimates.
- Invitations are not emailed.
- Documents are stored as links, not uploaded files.
- Offline use is read-only and limited to the print view.
- Admins cannot permanently delete users or sign in as them.
- The code contains route-optimisation and nearby-place components that no screen uses yet, and an API for copying a shared trip that has no button.

## Possible next steps

Live exchange rates, email invitations, browser tests, and connecting the unused components and the copy action to the interface.
