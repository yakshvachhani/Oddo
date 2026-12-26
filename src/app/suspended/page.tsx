// Where a suspended account lands (see leaveSuspendedAccount in lib/api/client.ts).
// Anyone else is sent on, so it can't trap a restored user or cause a redirect loop.

import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { SuspendedNotice } from './SuspendedNotice'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Account suspended', robots: { index: false, follow: false } }

export default async function SuspendedPage() {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { suspendedAt: true } })
  if (!row?.suspendedAt) redirect('/dashboard')

  return <SuspendedNotice />
}
