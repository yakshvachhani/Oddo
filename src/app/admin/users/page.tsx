import { adminMetadata, requireAdminPage } from '@/lib/auth/admin'
import { UsersView } from '@/features/admin/UsersView'

export const dynamic = 'force-dynamic'
export const generateMetadata = adminMetadata({ title: 'Users' })

export default async function AdminUsersPage() {
  await requireAdminPage()
  return <UsersView />
}
