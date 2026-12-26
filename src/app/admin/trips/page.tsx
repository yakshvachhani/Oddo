import { adminMetadata, requireAdminPage } from '@/lib/auth/admin'
import { TripsView } from '@/features/admin/TripsView'

export const dynamic = 'force-dynamic'
export const generateMetadata = adminMetadata({ title: 'Trips' })

export default async function AdminTripsPage() {
  await requireAdminPage()
  return <TripsView />
}
