// The admin area's own layout (no site navbar). The check here keeps the frame
// itself from non-admins; every page below ALSO calls requireAdminPage, because
// layouts are not re-run when moving between pages.

import React from 'react'
import { adminMetadata, requireAdminPage } from '@/lib/auth/admin'
import { AdminShell } from '@/features/admin/AdminShell'

export const dynamic = 'force-dynamic'
export const generateMetadata = adminMetadata({
  title: { default: 'Admin', template: '%s | GlobeTrotter Admin' },
  robots: { index: false, follow: false },
})

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { email } = await requireAdminPage()
  return <AdminShell email={email}>{children}</AdminShell>
}
