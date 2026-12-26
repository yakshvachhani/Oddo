import { adminMetadata, requireAdminPage } from '@/lib/auth/admin'
import { OverviewView } from '@/features/admin/OverviewView'

export const dynamic = 'force-dynamic'
export const generateMetadata = adminMetadata({ title: 'Overview' })

export default async function AdminOverviewPage() {
  await requireAdminPage()
  return <OverviewView />
}
