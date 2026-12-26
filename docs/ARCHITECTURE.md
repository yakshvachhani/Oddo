# Architecture

## Overview

```mermaid
flowchart LR
  B[Browser<br/>React + SWR] -->|pages and /api| N[Next.js 16 server<br/>proxy, route handlers]
  B -->|sign in| A[Supabase Auth]
  B <-->|live-update nudges| R[Supabase Realtime]
  N -->|Prisma| P[(Postgres)]
  N -->|check session| A
  N -->|sign / delete photos| S[Supabase Storage<br/>private bucket]
  B -->|upload via API or own folder| S
  N -->|send nudge| R
  N -.optional.-> G[Google Gemini]
```

The browser also loads map tiles from OpenStreetMap and images from Unsplash. Place search can query Nominatim.

## Code layout

| Path | Contents |
|---|---|
| `src/app` | Pages and API route handlers |
| `src/features` | UI grouped by feature |
| `src/components` | Shared UI |
| `src/hooks` | SWR data hooks |
| `src/lib` | Auth, validation, admin, realtime, offline, trip logic |
| `src/services` | Places, currency, export, rule-based planner |
| `src/proxy.ts` | Session refresh and redirects for protected pages |
| `prisma` | Schema and migrations |
| `tests/integration` | Route and policy tests against a real Postgres |

## A request

1. `src/proxy.ts` refreshes the session and redirects signed-out visitors away from protected pages.
2. Route handlers for private data call `requireAuth`, `requireTripAccess` or `requireAdmin`. These read the database on every request, so removal and suspension apply at once.
3. Input is validated with Zod, then Prisma reads or writes.
4. After a successful change to a trip, the server sends a contentless "something changed" message to the private channel `trip:<id>`. Other members' pages re-fetch through the API, so role rules still apply.

## Security

- Tables have row level security enabled and no `anon` / `authenticated` grants. Only the server, through Prisma, reads and writes them.
- Trip photos are in a private bucket. The server issues short-lived signed links after checking access. Storage and Realtime policies also refuse suspended accounts.
- Invite tokens are stored only as SHA-256 hashes.
- The AI planner and photo uploads are rate limited with counters in Postgres.
- The service-role key is used on the server only.

## Data model

```mermaid
erDiagram
  User ||--o{ Trip : owns
  User ||--o{ SavedDestination : saves
  User ||--o{ PlaceReview : writes
  User ||--o{ PlacePhoto : uploads
  User |o--o{ TripMember : "joins as"
  City ||--o{ Activity : has
  City |o--o{ ItineraryDay : "visited on"
  City ||--o{ SavedDestination : "saved as"
  Activity |o--o{ ItineraryItem : "used in"
  Trip ||--o{ ItineraryDay : has
  Trip ||--o{ TripMember : has
  Trip ||--o{ TripShare : has
  Trip ||--o{ BudgetItem : has
  Trip ||--o{ Booking : has
  Trip ||--o{ PackingItem : has
  Trip |o--o{ TravelNote : has
  Trip ||--o{ TravelDocument : has
  Trip ||--o{ JournalEntry : has
  Trip ||--o{ RoadTripRoute : has
  Trip |o--o{ PlacePhoto : has
  ItineraryDay ||--o{ ItineraryItem : contains
  ItineraryItem |o--o| BudgetItem : "costs"
  BudgetItem ||--o{ ExpenseSplit : "split into"

  User {
    string id PK
    string email UK
    boolean is_admin
    datetime suspended_at
  }
  City {
    string id PK
    string name
    string country
    datetime hidden_at
  }
  Activity {
    string id PK
    string city_id FK
    string name
    datetime hidden_at
  }
  Trip {
    string id PK
    string user_id FK
    string title
    string status
    date start_date
    date end_date
    decimal total_budget
  }
  ItineraryDay {
    string id PK
    string trip_id FK
    string city_id FK
    int day_number
    date date
  }
  ItineraryItem {
    string id PK
    string day_id FK
    string activity_id FK
    string title
    int sort_order
  }
  TripMember {
    string id PK
    string trip_id FK
    string user_id FK
    string email
    string role
    string status
    string invite_token_hash UK
  }
  TripShare {
    string id PK
    string trip_id FK
    string share_token UK
    boolean is_active
  }
  BudgetItem {
    string id PK
    string trip_id FK
    string itinerary_item_id FK
    decimal amount
    boolean is_paid
  }
  ExpenseSplit {
    string id PK
    string budget_item_id FK
    string member_email
    decimal amount
    boolean is_settled
  }
  Booking {
    string id PK
    string trip_id FK
    string type
    string confirmation_number
  }
  PackingItem {
    string id PK
    string trip_id FK
    string name
    boolean is_packed
  }
  TravelNote {
    string id PK
    string trip_id FK
    string user_id
    string title
  }
  TravelDocument {
    string id PK
    string trip_id FK
    string user_id
    string file_url
  }
  JournalEntry {
    string id PK
    string trip_id FK
    string user_id
    int day_number
  }
  RoadTripRoute {
    string id PK
    string trip_id FK
    string origin
    string destination
  }
  SavedDestination {
    string id PK
    string user_id FK
    string city_id FK
  }
  PlaceReview {
    string id PK
    string user_id FK
    string place_name
    int rating
    datetime hidden_at
  }
  PlacePhoto {
    string id PK
    string user_id FK
    string trip_id FK
    string storage_path
  }
  RateLimit {
    string key PK
    datetime window_start PK
    int count
  }
  AdminAuditLog {
    string id PK
    string actor_id
    string action
    string target_id
  }
```

`TravelNote.user_id`, `TravelDocument.user_id`, `JournalEntry.user_id` and `AdminAuditLog.actor_id` hold user ids without a foreign key. `RateLimit` and `AdminAuditLog` stand alone. The diagram shows the main columns; `prisma/schema.prisma` is the source of truth.
