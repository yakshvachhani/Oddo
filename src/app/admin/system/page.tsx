import { adminMetadata, requireAdminPage } from '@/lib/auth/admin'
import { SystemView } from '@/features/admin/SystemView'

export const dynamic = 'force-dynamic'
export const generateMetadata = adminMetadata({ title: 'System' })

export default async function AdminSystemPage() {
  await requireAdminPage()
  return <SystemView />
}
