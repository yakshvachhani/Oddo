// ============================================================
// Shared Trip Contract — Developer 1 & Developer 2
// ============================================================
// IMPORTANT: Coordinate with Developer 2 before modifying.
// Both feature trees import their shared domain types from here.
// ============================================================

// ─── Core Geo & Classification Types ─────────────────────────

export type Coordinates = {
  lat: number
  lng: number
}

export type TimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING'

export type PlaceCategory =
  | 'HOTEL'
  | 'RESTAURANT'
  | 'ATTRACTION'
  | 'TRANSIT'
  | 'SHOPPING'
  | 'NATURE'
  | 'OTHER'

export type TravelMode = 'DRIVE' | 'TRANSIT' | 'WALK'

export type DistanceUnit = 'KM' | 'MI'

// ─── Destination & Trip Core Types ───────────────────────────

export type Destination = {
  id: string
  city: string
  country: string
  countryCode: string
  coordinates: Coordinates
  coverImageUrl?: string
}

export type TripActivity = {
  id: string
  dayId: string
  title: string
  description?: string
  category: PlaceCategory
  slot: TimeSlot
  /** 24-hour "HH:MM" format */
  startTime: string
  /** 24-hour "HH:MM" format */
  endTime: string
  durationMinutes: number
  estimatedCostUsd: number
  address?: string
  coordinates?: Coordinates
  rating?: number
  notes?: string
  sortOrder: number
  source?: 'MANUAL' | 'NEARBY' | 'AI'
}

export type TripDay = {
  id: string
  dayNumber: number
  /** "YYYY-MM-DD" */
  date: string
  destinationId?: string
  cityLabel?: string
  notes?: string
  activities: TripActivity[]
}

export type TripPlan = {
  id: string
  title: string
  description?: string
  coverImageUrl?: string
  /** "YYYY-MM-DD" */
  startDate: string
  /** "YYYY-MM-DD" */
  endDate: string
  currency: string
  destinations: Destination[]
  days: TripDay[]
  packingList: PackingList
  createdAt: string
  updatedAt: string
}

// ─── Packing Lists & Checklists ──────────────────────────────

export type PackingCategory =
  | 'CLOTHING'
  | 'ELECTRONICS'
  | 'DOCUMENTS'
  | 'TOILETRIES'
  | 'OTHER'

export type PackingItem = {
  id: string
  label: string
  category: PackingCategory
  quantity: number
  packed: boolean
  notes?: string
}

export type PackingList = {
  items: PackingItem[]
  templateId?: string
  updatedAt: string
}

export type PackingListTemplate = {
  id: string
  name: string
  description?: string
  items: Array<Omit<PackingItem, 'id' | 'packed'>>
  createdAt: string
}

// ─── Maps, Nearby Discovery & Route Optimization ─────────────

export type NearbyPlace = {
  id: string
  name: string
  category: PlaceCategory
  description: string
  address: string
  coordinates: Coordinates
  rating: number
  estimatedCostUsd: number
  suggestedDurationMinutes: number
  distanceKm: number
}

export type RouteSegment = {
  fromActivityId: string
  toActivityId: string
  fromTitle: string
  toTitle: string
  distanceKm: number
  distanceMiles: number
  durationMinutes: number
  estimatedFuelCostUsd: number
  estimatedTransitCostUsd: number
}

export type DayRouteSummary = {
  dayId: string
  mode: TravelMode
  totalDistanceKm: number
  totalDistanceMiles: number
  totalDurationMinutes: number
  totalFuelCostUsd: number
  totalTransitCostUsd: number
  segments: RouteSegment[]
}

export type OptimizedRouteResult = {
  orderedActivities: TripActivity[]
  originalSummary: DayRouteSummary
  optimizedSummary: DayRouteSummary
  distanceSavedKm: number
  timeSavedMinutes: number
}

// ─── AI Travel Assistant ─────────────────────────────────────

export type BudgetTier = 'BUDGET' | 'MODERATE' | 'LUXURY'
export type TravelStyle = 'RELAXED' | 'CULTURAL' | 'ADVENTURE' | 'FOODIE'
export type GroupType = 'SOLO' | 'COUPLE' | 'FAMILY' | 'FRIENDS'

export type AIPlannerRequest = {
  destinations: string[]
  durationDays: number
  budgetTier: BudgetTier
  travelStyle: TravelStyle
  groupType: GroupType
  currency?: string
}

export type AISuggestedActivity = {
  id: string
  slot: TimeSlot
  title: string
  description: string
  category: PlaceCategory
  startTime: string
  endTime: string
  durationMinutes: number
  estimatedCostUsd: number
  coordinates?: Coordinates
  address?: string
}

export type AIPlannerDay = {
  dayNumber: number
  cityLabel: string
  theme: string
  activities: AISuggestedActivity[]
}

export type AIPlannerResponse = {
  title: string
  summary: string
  source: 'LIVE_AI' | 'SMART_ENGINE'
  budgetTier: BudgetTier
  travelStyle: TravelStyle
  groupType: GroupType
  totalEstimatedCostUsd: number
  days: AIPlannerDay[]
}

// ─── Developer 2 Extension Points (Do not alter here) ────────

export type ExpenseSplitReference = {
  activityId?: string
  amountUsd: number
  paidByMemberId: string
}

export type BookingDocumentReference = {
  id: string
  tripId: string
  title: string
  type: 'FLIGHT' | 'HOTEL' | 'ACTIVITY' | 'INSURANCE' | 'OTHER'
}
