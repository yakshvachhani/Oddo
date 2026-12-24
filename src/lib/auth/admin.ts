// ============================================================
// Server-side admin check for pages (API routes use requireAdmin in helpers.ts).
// isAdmin is read from the database on every call, never from the session or
// a cookie, so revoking it takes effect immediately. Non-admins and signed-out
// visitors get a plain 404, so the page's existence isn't advertised.
// ============================================================

import { notFound } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

export async function requireAdminPage(): Promise<{ userId: string }> {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) notFound()

  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { isAdmin: true } })
  if (!row?.isAdmin) notFound()
  return { userId: user.id }
}
