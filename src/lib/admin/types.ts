// Shapes shared by the admin API and the admin pages (no server imports).

export const AUDIT_ACTIONS = {
  USER_SUSPENDED: 'Suspended user',
  USER_RESTORED: 'Restored user',
  ADMIN_GRANTED: 'Made admin',
  ADMIN_REMOVED: 'Removed admin',
  REVIEW_HIDDEN: 'Hid review',
  REVIEW_SHOWN: 'Unhid review',
  REVIEW_DELETED: 'Deleted review',
  CITY_ADDED: 'Added city',
  CITY_EDITED: 'Edited city',
  CITY_HIDDEN: 'Hid city',
  CITY_SHOWN: 'Unhid city',
  CITY_DELETED: 'Deleted city',
  ACTIVITY_ADDED: 'Added activity',
  ACTIVITY_EDITED: 'Edited activity',
  ACTIVITY_HIDDEN: 'Hid activity',
  ACTIVITY_SHOWN: 'Unhid activity',
  ACTIVITY_DELETED: 'Deleted activity',
} as const

export type AuditAction = keyof typeof AUDIT_ACTIONS
export type AuditTargetType = 'USER' | 'REVIEW' | 'CITY' | 'ACTIVITY'

export const ADMIN_PAGE_SIZE = 25

export interface AdminPageOf<T> {
  items: T[]
  total: number
  page: number
  pageCount: number
}

export interface AdminUserRow {
  id: string
  email: string
  fullName: string | null
  isAdmin: boolean
  suspendedAt: string | null
  createdAt: string
  tripCount: number
  isMe: boolean
}

export interface AdminTripRow {
  id: string
  title: string
  ownerName: string | null
  ownerEmail: string
  startDate: string
  endDate: string
  status: string
  /** The owner plus everyone who accepted an invite */
  memberCount: number
}

export interface AdminReviewRow {
  id: string
  authorName: string
  authorEmail: string
  placeName: string
  rating: number
  comment: string
  photoUrl: string | null
  hiddenAt: string | null
  createdAt: string
}

export interface AdminCityRow {
  id: string
  name: string
  country: string
  countryCode: string
  description: string | null
  imageUrl: string | null
  latitude: string | null
  longitude: string | null
  timezone: string | null
  hiddenAt: string | null
  activityCount: number
  tripCount: number
  savedCount: number
}

export interface AdminActivityRow {
  id: string
  cityId: string
  cityName: string
  cityHidden: boolean
  name: string
  description: string | null
  category: string
  durationMinutes: number | null
  estimatedCost: string | null
  currency: string
  imageUrl: string | null
  address: string | null
  rating: string | null
  hiddenAt: string | null
  /** How many itinerary entries use it */
  usedCount: number
}

export interface AdminAuditRow {
  id: string
  actorEmail: string
  action: string
  targetType: string
  targetLabel: string
  details: Record<string, unknown> | null
  createdAt: string
}

export interface AdminSystem {
  database: { ok: boolean; responseMs: number; migrations: number | null; latestMigration: string | null; failedMigrations: number | null }
  ai: { configured: boolean }
  storage: { bucketReady: boolean; serverKeyConfigured: boolean }
  rateLimitHits: Array<{ key: string; limitName: string; who: string; blocked: number; limit: number; windowStart: string }>
}

export const GROWTH_RANGES = [7, 30, 90] as const
export type GrowthRange = (typeof GROWTH_RANGES)[number]
export type GrowthMetric = 'users' | 'trips' | 'photos' | 'reviews'

export interface GrowthSeries {
  total: number
  previousTotal: number
  /** One entry per day (7 and 30 days) or per week (90 days); dates are inclusive, UTC */
  points: Array<{ from: string; to: string; count: number }>
}

export interface AdminOverview {
  totals: Record<GrowthMetric, number>
  last24h: Record<GrowthMetric | 'aiRequests', number>
  days: GrowthRange
  growth: Record<GrowthMetric, GrowthSeries>
  popularCities: Array<{ id: string; name: string; country: string; trips: number }>
  recentActivity: Array<{ id: string; kind: 'signup' | 'trip' | 'photo' | 'review'; who: string; place: string | null; at: string }>
  generatedAt: string
}
