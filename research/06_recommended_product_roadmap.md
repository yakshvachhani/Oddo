# Recommended Product Roadmap

**Research Date:** 2026-12-23  
**Goal:** Build a comprehensive, luxury-grade travel management platform combining the strongest ideas from the 14 analyzed competitors—prioritized by user value, complexity, and differentiation.

---

## P0 – Essential (Core MVP)
1. **Multi-Auth & Protected User Accounts** *(Already implemented via Supabase Auth: Google, Apple, Email/Password, Reset, Verification)*
2. **Trip & Day-by-Day Itinerary Builder** *(Ref: Wanderlog, TripHobo)*
   - *Solves:* Fragmented notes and spreadsheets.
   - *Tech:* React/Next.js + PostgreSQL (Prisma) + drag-and-drop ordering. Complexity: **Medium**.
3. **Interactive Map with Destination & Activity Pins** *(Ref: Wanderlog, Google Maps)*
   - *Solves:* Understanding geographic proximity of planned stops.
   - *Tech:* Mapbox GL JS or Google Maps JS API + Places API. Complexity: **Medium**.
4. **Trip Budget & Expense Tracker** *(Ref: TravelSpend)*
   - *Solves:* Overspending and tracking costs across categories.
   - *Tech:* Decimal-safe DB ledger, category totals, daily/total progress ring. Complexity: **Low–Medium**.

---

## P1 – Important (High-Value UX Upgrades)
1. **Multi-Currency Auto-Conversion** *(Ref: TravelSpend, Budget Your Trip)*
   - *Solves:* Mental math when spending in foreign currencies.
   - *Tech:* Daily FX rate sync (e.g., ExchangeRate-API) + cached rates. Complexity: **Low**.
2. **Group Expense Splitting & Debt Simplification** *(Ref: Splitwise, TravelSpend)*
   - *Solves:* Awkward post-trip bill settling.
   - *Tech:* Equal/unequal/percentage split UI + min-cash-flow debt simplifier. Complexity: **Medium**.
3. **Calendar View & ICS/Google Calendar Sync** *(Ref: TripIt)*
   - *Solves:* Seeing travel dates alongside personal/work schedules.
   - *Tech:* Monthly/weekly/daily calendar UI + `.ics` feed export. Complexity: **Low–Medium**.
4. **Booking & Document Vault** *(Ref: TripIt, Lambus)*
   - *Solves:* Hunting through emails for boarding passes, hotel PINs, and PDFs.
   - *Tech:* Supabase Storage + structured booking metadata table. Complexity: **Low**.

---

## P2 – Advanced (AI, Collaboration & Automation)
1. **Split-Screen AI Itinerary Assistant** *(Ref: Mindtrip, Trip Planner AI)*
   - *Solves:* Blank-page syndrome when planning a new destination.
   - *Tech:* LLM API (Gemini/OpenAI) with structured JSON output grounded in Places API + one-click "Add to Itinerary". Complexity: **High**.
2. **Route Optimization & Travel Time Estimates** *(Ref: Wanderlog Pro, Roadtrippers)*
   - *Solves:* Backtracking and wasted transit time.
   - *Tech:* Google Routes API / Mapbox Optimization API. Complexity: **Medium**.
3. **Real-Time Group Collaboration** *(Ref: Wanderlog, Mindtrip)*
   - *Solves:* Multiple travelers editing the same trip simultaneously.
   - *Tech:* Supabase Realtime / WebSockets + role-based permissions (Editor/Viewer). Complexity: **Medium–High**.
4. **Email-to-Itinerary Forwarding** *(Ref: TripIt)*
   - *Solves:* Manual entry of flight/hotel confirmations.
   - *Tech:* Inbound email webhook (Postmark/SendGrid) + LLM/parser extraction. Complexity: **High**.

---

## P3 – Differentiation (Standout Innovations)
1. **Social Media / URL-to-Itinerary Import ("Start Anywhere")** *(Ref: Mindtrip, Wanderlog)*
   - *Solves:* Turning TikTok/Instagram Reels/blog links directly into pinned map stops.
   - *Tech:* URL/transcript/caption extraction + Places API entity matching. Complexity: **High**.
2. **Pre-Trip Cost Estimator by Travel Style** *(Ref: Budget Your Trip)*
   - *Solves:* Estimating realistic daily costs (Budget / Mid-Range / Luxury) before booking.
   - *Tech:* Curated city cost dataset + currency conversion. Complexity: **Medium**.
3. **Offline-First PWA Mode** *(Ref: TravelSpend, Wanderlog Pro)*
   - *Solves:* Accessing itineraries, docs, and logging expenses without roaming data.
   - *Tech:* Service Worker + IndexedDB sync queue. Complexity: **High**.
