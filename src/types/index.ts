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
  /** The caller's role on this trip (set by the API) */
  myRole?: 'OWNER' | 'EDITOR' | 'VIEWER'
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
  /** Send back as ifUpdatedAt when saving, so edits made by someone else aren't silently overwritten */
  updatedAt?: string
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
  latitude: string | null   // Decimal as string
  longitude: string | null
  placeId: string | null
  updatedAt?: string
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
  latitude?: number
  longitude?: number
  placeId?: string
}

export type UpdateItineraryItemRequest = Partial<CreateItineraryItemRequest> & {
  /** updated_at of the item as the form last saw it (omit to overwrite whatever is there) */
  ifUpdatedAt?: string
}

export type UpdateItineraryDayRequest = {
  cityId?: string | null
  notes?: string | null
  ifUpdatedAt?: string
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

// ─── Trip Modules (bookings, docs, notes, packing, journal, group) ──

export type BookingType = 'HOTEL' | 'FLIGHT' | 'CAR_RENTAL' | 'TRAIN' | 'ACTIVITY' | 'OTHER'

export type TripBooking = {
  id: string
  tripId: string
  type: BookingType
  title: string
  provider: string | null
  confirmationNumber: string | null
  startDateTime: string
  endDateTime: string | null
  location: string | null
  notes: string | null
  createdAt: string
  updatedAt?: string
}

export type DocumentCategory = 'PASSPORT' | 'VISA' | 'TICKET' | 'INSURANCE' | 'EMERGENCY' | 'OTHER'

export type TripDocument = {
  id: string
  tripId: string
  category: DocumentCategory
  title: string
  fileUrl: string
  expiryDate: string | null
  createdAt: string
}

export type TripNote = {
  id: string
  tripId: string | null
  folder: string
  title: string
  content: string
  isPinned: boolean
  createdAt: string
  updatedAt: string
}

export type TripPackingItem = {
  id: string
  tripId: string
  category: string
  name: string
  quantity: number
  isPacked: boolean
}

export type TripJournalEntry = {
  id: string
  tripId: string
  userId: string
  dayNumber: number
  title: string
  content: string
  location: string | null
  photoUrls: string[]
  createdAt: string
}

export type TripRosterRole = 'OWNER' | 'EDITOR' | 'VIEWER'

/** Trip owner + invited TripMember rows. Email is the stable identity. */
export type TripRosterMember = {
  /** TripMember id, or "owner" for the trip owner */
  id: string
  email: string
  name: string
  role: TripRosterRole
  /** PENDING = invited, no access yet · REMOVED = former member (kept for past expenses) */
  status: 'ACCEPTED' | 'PENDING' | 'REMOVED'
  /** Account id once the person has accepted (null before). Used to match realtime presence to a name. */
  userId?: string | null
}

export type GroupExpenseSplit = {
  id: string
  memberEmail: string
  amount: string
  percentage: string | null
  isSettled: boolean
}

export type GroupExpense = {
  id: string
  label: string
  category: BudgetCategory
  amount: string
  currency: string
  paidByEmail: string
  isPaid: boolean
  createdAt: string
  splits: GroupExpenseSplit[]
}

export type GroupExpensesResponse = {
  currency: string
  members: TripRosterMember[]
  expenses: GroupExpense[]
}

export type CommunityReview = {
  id: string
  userId: string
  authorName: string
  placeName: string
  rating: number
  comment: string
  photoUrl: string | null
  createdAt: string
}

export type PlacePhoto = {
  id: string
  tripId: string | null
  /** True when the logged-in user uploaded it */
  uploadedByMe: boolean
  placeName: string
  /** Short-lived signed URL (private bucket); null if signing failed */
  url: string | null
  urlExpiresAt: string
  createdAt: string
}
