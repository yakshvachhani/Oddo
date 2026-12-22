// ============================================================
// GlobeTrotter — Shared TypeScript Types
// Owner: Yaksh (Technical Lead)
// ============================================================
// ALL developers import from "@/types".
// DO NOT redefine these types in individual components/pages.
// DO NOT modify without agreement from Yaksh + Dhanvi.
// ============================================================

// ─── Status Enums ────────────────────────────────────────────

export type TripStatus =
  | 'DRAFT'
  | 'PLANNED'
  | 'ONGOING'
  | 'COMPLETED'
  | 'CANCELLED'

export type ActivityCategory =
  | 'SIGHTSEEING'
  | 'FOOD'
  | 'ADVENTURE'
  | 'CULTURE'
  | 'SHOPPING'
  | 'WELLNESS'
  | 'TRANSPORT'
  | 'OTHER'

export type BudgetCategory =
  | 'ACCOMMODATION'
  | 'TRANSPORT'
  | 'FOOD'
  | 'ACTIVITY'
  | 'SHOPPING'
  | 'OTHER'

export type SupportedCurrency =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'INR'
  | 'JPY'
  | 'AUD'
  | 'CAD'

// ─── API Envelope ─────────────────────────────────────────────

/** Standard API response wrapper used by ALL endpoints */
export type ApiResponse<T> = {
  data: T | null
  error: string | null
}

/** Paginated list wrapper */
export type PaginatedData<T> = {
  items: T[]
  nextCursor: string | null
  total: number
}

// ─── Entity Types ─────────────────────────────────────────────
// These match the exact shapes returned by the API (Section 13).

export type UserProfile = {
  id: string
  email: string
  fullName: string | null
  avatarUrl: string | null
  bio: string | null
  preferredCurrency: SupportedCurrency
  isAdmin: boolean
  createdAt: string // ISO 8601
}

export type City = {
  id: string
  name: string
  country: string
  countryCode: string
  description: string | null
  imageUrl: string | null
  latitude: string | null  // Decimal returned as string
  longitude: string | null
  timezone: string | null
}

export type Activity = {
  id: string
  cityId: string
  name: string
  description: string | null
  category: ActivityCategory
  durationMinutes: number | null
  estimatedCost: string | null  // Decimal returned as string e.g. "15.00"
  currency: string
  imageUrl: string | null
  address: string | null
  rating: string | null  // e.g. "4.70"
}

export type Trip = {
  id: string
  userId: string
  title: string
  description: string | null
  coverImageUrl: string | null
  status: TripStatus
  startDate: string   // "YYYY-MM-DD"
  endDate: string     // "YYYY-MM-DD"
  totalBudget: string | null  // Decimal as string
  currency: string
  createdAt: string
  updatedAt: string
}

export type ItineraryDay = {
  id: string
  tripId: string
  dayNumber: number
  date: string         // "YYYY-MM-DD"
  cityId?: string | null
  city: City | null
  notes: string | null
  items: ItineraryItem[]
}

export type ItineraryItem = {
  id: string
  dayId: string
  activityId: string | null
  activity: Pick<Activity, 'id' | 'name' | 'rating'> | null
  title: string
  description: string | null
  category: ActivityCategory
  startTime: string | null   // "HH:MM" 24-hour
  endTime: string | null     // "HH:MM" 24-hour
  durationMinutes: number | null
  estimatedCost: string | null
  currency: string
  sortOrder: number
  notes: string | null
}

export type BudgetItem = {
  id: string
  tripId: string
  itineraryItemId: string | null
  category: BudgetCategory
  label: string
  amount: string   // Decimal as string
  currency: string
  isPaid: boolean
  paidAt: string | null
  createdAt: string
}

export type BudgetSummary = {
  tripId: string
  currency: string
  totalBudget: string | null
  totalEstimated: string
  totalPaid: string
  remaining: string | null  // null when totalBudget not set
  byCategory: Record<BudgetCategory, string>
  items: BudgetItem[]
}

export type TripShare = {
  id: string
  tripId: string
  shareToken: string
  isActive: boolean
  createdAt: string
  expiresAt: string | null
}

export type SavedDestination = {
  id: string
  userId: string
  cityId: string
  city: City
  createdAt: string
}

export type PublicTripView = {
  trip: Trip & {
    owner: Pick<UserProfile, 'fullName' | 'avatarUrl'>
  }
  days: ItineraryDay[]
  shareToken: string
}

// ─── Calendar / Timeline ──────────────────────────────────────

export type CalendarDay = {
  date: string              // "YYYY-MM-DD"
  isInTrip: boolean
  dayNumber: number | null
  city: Pick<City, 'id' | 'name'> | null
  itemCount: number
  totalCost: string
}

export type TimelineEntry = {
  date: string
  dayNumber: number
  city: City | null
  items: Array<ItineraryItem & { formattedTime: string }>
}

// ─── Request Types ────────────────────────────────────────────
// Used by frontend hooks when calling API endpoints.

export type CreateTripRequest = {
  title: string
  description?: string
  startDate: string   // "YYYY-MM-DD"
  endDate: string     // "YYYY-MM-DD"
  totalBudget?: number
  currency?: SupportedCurrency
  status?: TripStatus
}

export type UpdateTripRequest = Partial<CreateTripRequest> & {
  coverImageUrl?: string
}

export type CreateItineraryItemRequest = {
  activityId?: string
  title: string
  description?: string
  category: ActivityCategory
  startTime?: string    // "HH:MM"
  endTime?: string
  durationMinutes?: number
  estimatedCost?: number
  currency?: string
  sortOrder?: number
  notes?: string
}

export type UpdateItineraryItemRequest = Partial<CreateItineraryItemRequest>

export type UpdateItineraryDayRequest = {
  cityId?: string | null
  notes?: string | null
}

export type CreateBudgetItemRequest = {
  category: BudgetCategory
  label: string
  amount: number
  currency?: string
  isPaid?: boolean
}

export type UpdateBudgetItemRequest = Partial<CreateBudgetItemRequest> & {
  paidAt?: string | null
}

export type UpdateProfileRequest = {
  fullName?: string
  bio?: string
  preferredCurrency?: SupportedCurrency
  avatarUrl?: string
}

// ─── Admin Analytics ──────────────────────────────────────────

export type AdminPopularCity = {
  id: string
  name: string
  country: string
  countryCode: string
  tripDayCount: number
  savedCount: number
}

export type AdminPopularActivity = {
  id: string
  name: string
  cityName: string
  country: string
  category: ActivityCategory
  rating: string | null
  usageCount: number
}

export type AdminRecentTrip = {
  id: string
  title: string
  status: TripStatus
  ownerName: string | null
  ownerEmail: string
  startDate: string
  endDate: string
  createdAt: string
}

export type AdminAnalytics = {
  totals: {
    users: number
    trips: number
    cities: number
    activities: number
    itineraryItems: number
    budgetItems: number
    activeShares: number
  }
  tripsByStatus: Record<TripStatus, number>
  popularCities: AdminPopularCity[]
  popularActivities: AdminPopularActivity[]
  recentTrips: AdminRecentTrip[]
  generatedAt: string
}

// ─── UI State Types ───────────────────────────────────────────

export type LoadingState = 'idle' | 'loading' | 'success' | 'error'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export type Toast = {
  id: string
  type: ToastType
  message: string
  duration?: number  // ms, default 3000
}

// ─── Constants ───────────────────────────────────────────────

export const CURRENCY_SYMBOLS: Record<SupportedCurrency, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  JPY: '¥',
  AUD: 'A$',
  CAD: 'C$',
}

export const SUPPORTED_CURRENCIES: SupportedCurrency[] = [
  'USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD',
]

export const TRIP_STATUS_LABELS: Record<TripStatus, string> = {
  DRAFT: 'Draft',
  PLANNED: 'Planned',
  ONGOING: 'Ongoing',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

export const TRIP_STATUS_COLORS: Record<TripStatus, string> = {
  DRAFT: 'bg-gray-100 text-gray-700',
  PLANNED: 'bg-blue-100 text-blue-700',
  ONGOING: 'bg-green-100 text-green-700',
  COMPLETED: 'bg-purple-100 text-purple-700',
  CANCELLED: 'bg-red-100 text-red-700',
}

export const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  SIGHTSEEING: 'Sightseeing',
  FOOD: 'Food & Drink',
  ADVENTURE: 'Adventure',
  CULTURE: 'Culture',
  SHOPPING: 'Shopping',
  WELLNESS: 'Wellness',
  TRANSPORT: 'Transport',
  OTHER: 'Other',
}

export const BUDGET_CATEGORY_LABELS: Record<BudgetCategory, string> = {
  ACCOMMODATION: 'Accommodation',
  TRANSPORT: 'Transport',
  FOOD: 'Food & Drink',
  ACTIVITY: 'Activities',
  SHOPPING: 'Shopping',
  OTHER: 'Other',
}
