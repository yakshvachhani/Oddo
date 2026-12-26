import { adminMetadata, requireAdminPage } from '@/lib/auth/admin'
import { AuditView } from '@/features/admin/AuditView'

export const dynamic = 'force-dynamic'
export const generateMetadata = adminMetadata({ title: 'Audit log' })

export default async function AdminAuditPage() {
  await requireAdminPage()
  return <AuditView />
}
