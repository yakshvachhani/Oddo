// ============================================================
// Invite tokens. The raw token only ever exists in the owner's response
// (shown once as a copyable link); the database stores its SHA-256 hash.
// ============================================================

import { randomBytes, createHash } from 'node:crypto'

export const INVITE_TTL_DAYS = 14

export const hashInviteToken = (token: string) => createHash('sha256').update(token).digest('hex')

export function newInvite() {
  const token = randomBytes(32).toString('base64url')
  return {
    token,
    hash: hashInviteToken(token),
    expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000),
    path: `/invite/${token}`,
  }
}
