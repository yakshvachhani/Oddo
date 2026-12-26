// ============================================================
// Per-user rate limiting backed by Postgres (no extra service).
// Fixed window counters in `rate_limits`, incremented with a single atomic
// INSERT ... ON CONFLICT DO UPDATE, so concurrent requests on any number of
// server instances see one shared count. The window boundary and retry delay
// come from the database clock, so instances can't disagree about time.
// Trade-off: a fixed window allows up to 2x the limit across a boundary.
// ============================================================

import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/auth/helpers'

export interface RateLimitRule {
  /** Stable id, part of the counter key */
  name: string
  limit: number
  windowSeconds: number
  /** Shown to the user, e.g. "AI itinerary requests" */
  label: string
}

export const AI_ASSISTANT_LIMIT: RateLimitRule = {
  name: 'ai-assistant',
  limit: 10,
  windowSeconds: 10 * 60,
  label: 'AI itinerary requests',
}

export const PHOTO_UPLOAD_LIMIT: RateLimitRule = {
  name: 'photo-upload',
  limit: 20,
  windowSeconds: 60 * 60,
  label: 'photo uploads',
}

export const INVITE_CREATE_LIMIT: RateLimitRule = {
  name: 'invite-create',
  limit: 30,
  windowSeconds: 60 * 60,
  label: 'invite links',
}

export const INVITE_RESPONSE_LIMIT: RateLimitRule = {
  name: 'invite-respond',
  limit: 30,
  windowSeconds: 10 * 60,
  label: 'invite lookups',
}

export const BOOKING_PARSE_LIMIT: RateLimitRule = {
  name: 'booking-parse',
  limit: 30,
  windowSeconds: 60 * 60,
  label: 'confirmation imports',
}

/** Every rule above; the admin System page uses it to spot counters over their limit. */
export const ALL_RATE_LIMITS = [
  AI_ASSISTANT_LIMIT, PHOTO_UPLOAD_LIMIT, INVITE_CREATE_LIMIT, INVITE_RESPONSE_LIMIT, BOOKING_PARSE_LIMIT,
]

export function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'}`
  const minutes = Math.ceil(seconds / 60)
  return `${minutes} minute${minutes === 1 ? '' : 's'}`
}

function windowLabel(seconds: number): string {
  return seconds % 3600 === 0
    ? seconds === 3600 ? 'hour' : `${seconds / 3600} hours`
    : `${Math.round(seconds / 60)} minutes`
}

/**
 * Count one request for `userId` against `rule`.
 * Throws ApiError(429) with a Retry-After header once the window's limit is passed.
 */
export async function enforceRateLimit(userId: string, rule: RateLimitRule): Promise<void> {
  const key = `${rule.name}:${userId}`
  const rows = await prisma.$queryRaw<Array<{ count: number; retry_after: number }>>`
    INSERT INTO rate_limits ("key", window_start, "count")
    VALUES (
      ${key},
      to_timestamp(floor(extract(epoch FROM now()) / ${rule.windowSeconds}::float8) * ${rule.windowSeconds}::float8),
      1
    )
    ON CONFLICT ("key", window_start) DO UPDATE SET "count" = rate_limits."count" + 1
    RETURNING
      "count",
      GREATEST(1, ceil(extract(epoch FROM (window_start + make_interval(secs => ${rule.windowSeconds}::float8) - now()))))::int AS retry_after`

  // Occasional housekeeping so the table doesn't grow without bound
  if (Math.random() < 0.02) {
    prisma
      .$executeRaw`DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'`
      .catch(() => {})
  }

  const { count, retry_after } = rows[0]
  if (count > rule.limit) {
    throw new ApiError(
      429,
      `You've reached the limit of ${rule.limit} ${rule.label} per ${windowLabel(rule.windowSeconds)}. ` +
        `Please try again in ${formatWait(retry_after)}.`,
      { 'Retry-After': String(retry_after) }
    )
  }
}
