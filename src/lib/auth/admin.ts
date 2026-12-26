// ============================================================
// Server-side admin check for pages (API routes use requireAdmin in helpers.ts).
// isAdmin is read from the database on every call, never from the session or
// a cookie, so revoking it takes effect immediately. Non-admins and signed-out
// visitors get a plain 404, so the page's existence isn't advertised. The same
// goes for a suspended admin.
//
// Call it in EVERY admin page, not only the layout: Next.js doesn't re-run a
// layout when moving between pages under it. cache() makes the second call free.
// ============================================================

import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

const currentAdmin = cache(async (): Promise<{ userId: string; email: string } | null> => {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { isAdmin: true, suspendedAt: true, email: true } })
  return row?.isAdmin && !row.suspendedAt ? { userId: user.id, email: row.email } : null
})

export async function requireAdminPage(): Promise<{ userId: string; email: string }> {
  return (await currentAdmin()) ?? notFound()
}

/**
 * generateMetadata for admin pages. A plain `metadata` export is also sent with
 * the 404, so its title would tell everyone else which admin pages exist.
 */
export const adminMetadata = (metadata: Metadata) => async (): Promise<Metadata> => ((await currentAdmin()) ? metadata : {})
