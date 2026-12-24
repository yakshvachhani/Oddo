# Technical Feature & Architecture Analysis

**Research Date:** 2026-12-23

> **Methodology Note:** We explicitly distinguish between **(1) Confirmed** (documented by the vendor), **(2) Inferred** (observed from product behavior), and **(3) Unknown**.

| Feature Domain | Confirmed Technology (Publicly Documented) | Inferred Technology (Observable Behavior) | Unknown |
|---|---|---|---|
| **AI Travel Planning** | **Booking.com:** OpenAI LLM integration.<br>**Lambus:** AI Connector for ChatGPT, Claude, Gemini.<br>**Google Maps:** Google Gemini. | **Mindtrip / Layla AI / Trip Planner AI:** Structured JSON/function-calling LLM outputs grounded against a POI vector/relational database (e.g., Mindtrip's 11M+ POI database) to prevent hallucinations. | Exact prompt templates, fine-tuning datasets, and token-caching strategies. |
| **Maps & Routing** | **Google Maps:** Proprietary Google Maps/Gemini stack.<br>**Wanderlog / Trip Planner AI:** Google Maps export/integration. | **Roadtrippers / Lambus / Mindtrip:** Mapbox GL JS or Google Maps JS API with Directions/Routes API and TSP (Traveling Salesman) heuristics for route optimization. | Exact tile provider pricing tiers and custom routing weights. |
| **Booking & Live Pricing** | **Mindtrip:** Sabre (440+ airlines), Priceline, Viator.<br>**Layla AI:** Skyscanner, Booking.com feeds.<br>**TripHobo / Trip Planner AI:** Booking.com, Expedia, Viator affiliates. | **TripIt / Wanderlog:** Inbound email webhook (e.g., SendGrid/Mailgun/Postmark) + MIME/HTML parser + LLM/regex extraction for PNR, dates, and confirmation numbers. | Exact affiliate commission rates and Sabre GDS contract terms. |
| **Real-Time Collaboration** | — | **Wanderlog / Mindtrip / Lambus:** WebSockets or CRDT/OT sync (e.g., Supabase Realtime, Yjs, or Firestore) for multi-user live itinerary editing. | Exact conflict-resolution protocol. |
| **Expenses & Multi-Currency** | **TravelSpend:** 170+ currencies, Apple Pay iOS integration. | **TravelSpend / Splitwise / Lambus:** Daily FX rate cron job (e.g., OpenExchangeRates / Fixer), decimal-safe ledger transactions, and graph-based debt simplification (min-cash-flow algorithm). | Exact FX rate provider. |
| **Offline Access** | **Google Maps / TripIt / TravelSpend / Wanderlog:** Local device storage for trips/maps. | **Web:** IndexedDB / Service Workers (PWA). **Mobile:** SQLite / Realm with optimistic sync queues. | Exact conflict resolution on reconnect. |
| **Authentication** | **Standard:** OAuth 2.0 (Google, Apple) + Email/Password. | Session cookies / JWTs (e.g., Supabase Auth, Auth0, Firebase Auth). | Internal MFA/SSO enterprise setups. |
