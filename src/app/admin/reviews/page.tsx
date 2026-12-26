import { adminMetadata, requireAdminPage } from '@/lib/auth/admin'
import { ReviewsView } from '@/features/admin/ReviewsView'

export const dynamic = 'force-dynamic'
export const generateMetadata = adminMetadata({ title: 'Reviews' })

export default async function AdminReviewsPage() {
  await requireAdminPage()
  return <ReviewsView />
}
