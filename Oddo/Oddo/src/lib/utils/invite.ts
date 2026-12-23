// ============================================================
// Feature 7: Invite Token Helpers
// ============================================================

import crypto from 'crypto'

export const INVITE_EXPIRY_DAYS = 7

/**
 * Generates a URL-safe cryptographically random invite token.
 */
export function generateInviteToken(): string {
  return crypto.randomBytes(24).toString('base64url')
}

/**
 * Builds the public/app invite acceptance URL.
 */
export function buildInviteUrl(token: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  return `${baseUrl}/invites/${token}`
}

/**
 * Computes default invite expiry timestamp (7 days from now).
 */
export function getInviteExpiryDate(days = INVITE_EXPIRY_DAYS): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000)
}
