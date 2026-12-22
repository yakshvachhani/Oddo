// ============================================================
// Share Token Utilities
// Owner: Yaksh
// ============================================================

import { randomBytes } from 'crypto'

/**
 * Generates a cryptographically random 16-character alphanumeric
 * share token. Used to create public itinerary share URLs.
 *
 * Output is URL-safe: only [A-Za-z0-9] characters.
 */
export function generateShareToken(): string {
  // Generate 12 random bytes → 16 base64url chars, stripped to alnum
  let token = ''
  while (token.length < 16) {
    const bytes = randomBytes(16)
    token += bytes.toString('base64url').replace(/[^A-Za-z0-9]/g, '')
  }
  return token.slice(0, 16)
}

/**
 * Builds the full public share URL for a given token.
 * e.g. "https://globetrotter.app/share/AbCdEfGhIjKlMnOp"
 */
export function buildShareUrl(shareToken: string): string {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  return `${baseUrl}/share/${shareToken}`
}

/**
 * Validates that a share token is exactly 16 alphanumeric characters.
 */
export function isValidShareToken(token: string): boolean {
  return /^[A-Za-z0-9]{16}$/.test(token)
}
