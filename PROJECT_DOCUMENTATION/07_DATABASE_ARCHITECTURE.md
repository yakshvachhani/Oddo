# 07. Database Architecture

**Analysis Date:** 2026-12-24  
**ORM:** Prisma `6.8.2` (`prisma/schema.prisma`)  
**Database Engine:** PostgreSQL (Supabase)  
**Total Models:** **17 models** (0 Prisma `enum` blocks — string columns with comment-documented allowed values).

## 1. Mermaid Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Trip : "owns"
    User ||--o{ SavedDestination : "bookmarks"
    City ||--o{ Activity : "contains"
    City ||--o{ ItineraryDay : "assigned to"
    City ||--o{ SavedDestination : "bookmarked in"
    Trip ||--o{ ItineraryDay : "has days"
    Trip ||--o{ BudgetItem : "tracks"
    Trip ||--o{ TripShare : "shared via"
    Trip ||--o{ TripMember : "collaborates with"
    Trip ||--o{ TravelNote : "contains"
    Trip ||--o{ TravelDocument : "stores"
    Trip ||--o{ Booking : "holds"
    Trip ||--o{ PackingItem : "lists"
    Trip ||--o{ JournalEntry : "records"
    Trip ||--o{ RoadTripRoute : "routes"
    ItineraryDay ||--o{ ItineraryItem : "schedules"
    Activity ||--o{ ItineraryItem : "referenced by"
    ItineraryItem ||--o| BudgetItem : "links cost to"
    BudgetItem ||--o{ ExpenseSplit : "split via"
```

## 2. Model-by-Model Summary

| Model (`@@map`) | Primary Key | Foreign Keys & Cascades | Key Fields / Constraints | Actively Queried in API? |
|---|---|---|---|---|
| `User` (`users`) | `id` (UUID) | — | `email` (`@unique`), `fullName`, `avatarUrl`, `bio`, `preferredCurrency` (`USD`), `isAdmin` | Yes (`/api/users/me`, `requireAuth` upsert) |
| `City` (`cities`) | `id` (UUID) | — | `name`, `country`, `countryCode`, `latitude`, `longitude`, `timezone` | Yes (`/api/cities`, `seed.ts`) |
| `Activity` (`activities`) | `id` (UUID) | `cityId -> City` | `name`, `category`, `durationMinutes`, `estimatedCost`, `rating` | Yes (`/api/activities`, `/api/cities/[cityId]/activities`) |
| `Trip` (`trips`) | `id` (UUID) | `userId -> User` (no cascade on `Trip` side; `User.delete` cascades if DB allows—missing `onDelete: Cascade` on `Trip.user`) | `title`, `status` (`DRAFT` default), `startDate`, `endDate`, `totalBudget`, `currency` | Yes (`/api/trips/**`) |
| `ItineraryDay` (`itinerary_days`) | `id` (UUID) | `tripId -> Trip` (`Cascade`), `cityId -> City` | `dayNumber`, `date`, `notes`, `@@unique([tripId, dayNumber])` | Yes |
| `ItineraryItem` (`itinerary_items`) | `id` (UUID) | `dayId -> ItineraryDay` (`Cascade`), `activityId -> Activity` | `title`, `category`, `startTime`, `endTime`, `estimatedCost`, `sortOrder` | Yes |
| `BudgetItem` (`budget_items`) | `id` (UUID) | `tripId -> Trip` (`Cascade`), `itineraryItemId -> ItineraryItem` (`@unique`) | `category`, `label`, `amount`, `currency`, `isPaid`, `paidAt` | Yes |
| `TripShare` (`trip_shares`) | `id` (UUID) | `tripId -> Trip` (`Cascade`) | `shareToken` (`@unique`), `isActive`, `expiresAt` | Yes |
| `SavedDestination` (`saved_destinations`) | `id` (UUID) | `userId -> User` (`Cascade`), `cityId -> City` (`Cascade`) | `@@unique([userId, cityId])` | Yes |
| `TripMember` (`trip_members`) | `id` (UUID) | `tripId -> Trip` (`Cascade`) | `email`, `name`, `role` (`VIEWER`), `@@unique([tripId, email])` | **No** (unused in APIs) |
| `ExpenseSplit` (`expense_splits`) | `id` (UUID) | `budgetItemId -> BudgetItem` (`Cascade`) | `memberEmail`, `amount`, `percentage`, `isSettled` | **No** (unused in APIs) |
| `TravelNote` (`travel_notes`) | `id` (UUID) | `tripId -> Trip` (`Cascade`, optional) | `userId` (`@@index`), `folder`, `title`, `content`, `isPinned` | Partial (`/api/trips/[tripId]/notes`) |
| `TravelDocument` (`travel_documents`) | `id` (UUID) | `tripId -> Trip` (`Cascade`) | `userId`, `category`, `title`, `fileUrl`, `expiryDate`, `@@index([tripId, userId])` | **No** (unused in APIs) |
| `Booking` (`bookings`) | `id` (UUID) | `tripId -> Trip` (`Cascade`) | `type`, `title`, `provider`, `confirmationNumber`, `startDateTime`, `@@index([tripId])` | Partial (`/api/trips/[tripId]/bookings`) |
| `PackingItem` (`packing_items`) | `id` (UUID) | `tripId -> Trip` (`Cascade`) | `category`, `name`, `quantity`, `isPacked`, `@@index([tripId])` | Partial (`/api/trips/[tripId]/packing`) |
| `JournalEntry` (`journal_entries`) | `id` (UUID) | `tripId -> Trip` (`Cascade`) | `userId`, `dayNumber`, `title`, `content`, `photoUrls[]`, `@@index([tripId])` | **No** (unused in APIs) |
| `RoadTripRoute` (`road_trip_routes`) | `id` (UUID) | `tripId -> Trip` (`Cascade`) | `origin`, `destination`, `stops[]`, `distanceKm`, `durationMins`, `estimatedFuel` | **No** (unused in APIs) |

## 3. Database Design Issues & Gaps
1. **Unmigrated / Missing Model for Reviews:** `src/app/api/reviews/route.ts` queries a Supabase `place_reviews` table via PostgREST, which does not exist in `prisma/schema.prisma`.
2. **No `onDelete: Cascade` on `Trip.user`:** Deleting a user in `/api/users/me` (`prisma.user.delete`) can fail with a foreign-key constraint violation if that user owns trips, because `Trip.user` lacks `onDelete: Cascade`.
3. **No `ItineraryItem` Coordinates in DB:** `ItineraryItem` lacks `latitude`/`longitude` columns in Prisma, whereas `InteractiveTripMap` requires `Coordinates` (`lat`/`lng`).
4. **Missing DB Indexes:** `Trip.userId`, `ItineraryDay.tripId`, `ItineraryItem.dayId`, `BudgetItem.tripId`, and `Activity.cityId` lack explicit `@@index` declarations.
5. **No Supabase RLS SQL Migrations Tracked:** `supabase/` only contains `config.jsonc` and `README.md`; no SQL migration files or RLS policy scripts exist in the repo.
