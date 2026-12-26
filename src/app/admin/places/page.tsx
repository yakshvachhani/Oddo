import { adminMetadata, requireAdminPage } from '@/lib/auth/admin'
import { PlacesView } from '@/features/admin/PlacesView'

export const dynamic = 'force-dynamic'
export const generateMetadata = adminMetadata({ title: 'Cities and activities' })

export default async function AdminPlacesPage() {
  await requireAdminPage()
  return <PlacesView />
}
