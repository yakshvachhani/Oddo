import { NextRequest } from 'next/server'
import { requireAuth, withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export interface CommunityReview {
  id: string
  userId: string
  authorName: string
  placeName: string
  rating: number
  comment: string
  photoUrl?: string | null
  createdAt: string
}

// In-memory fallback store if `place_reviews` table is not yet created in Postgres
const fallbackReviews: CommunityReview[] = []

export const GET = withErrorHandler(async (request: NextRequest) => {
  const { searchParams } = new URL(request.url)
  const placeName = searchParams.get('placeName')?.trim().toLowerCase()

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('place_reviews')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50)

  if (!error && data) {
    const mapped: CommunityReview[] = data.map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      authorName: r.author_name || 'Traveler',
      placeName: r.place_name,
      rating: r.rating,
      comment: r.comment,
      photoUrl: r.photo_url,
      createdAt: r.created_at,
    }))
    const filtered = placeName
      ? mapped.filter((r) => r.placeName.toLowerCase().includes(placeName))
      : mapped
    return apiSuccess(filtered)
  }

  const filteredFallback = placeName
    ? fallbackReviews.filter((r) => r.placeName.toLowerCase().includes(placeName))
    : fallbackReviews
  return apiSuccess(filteredFallback)
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAuth(request)
  const body = await request.json()

  const placeName = typeof body.placeName === 'string' ? body.placeName.trim() : ''
  const comment = typeof body.comment === 'string' ? body.comment.trim() : ''
  const rating = Number(body.rating)
  const photoUrl = typeof body.photoUrl === 'string' ? body.photoUrl.trim() || null : null

  if (!placeName) throw new ApiError(400, 'Place name is required.')
  if (!comment) throw new ApiError(400, 'Review comment is required.')
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5.')
  }

  const supabase = await createSupabaseServerClient()
  const { data: authData } = await supabase.auth.getUser()
  const authorName =
    (authData?.user?.user_metadata?.full_name as string | undefined) ||
    authData?.user?.email?.split('@')[0] ||
    'Traveler'

  const { data, error } = await supabase
    .from('place_reviews')
    .insert({
      user_id: userId,
      author_name: authorName,
      place_name: placeName,
      rating,
      comment,
      photo_url: photoUrl,
    })
    .select()
    .single()

  if (!error && data) {
    const review: CommunityReview = {
      id: data.id,
      userId: data.user_id,
      authorName: data.author_name || authorName,
      placeName: data.place_name,
      rating: data.rating,
      comment: data.comment,
      photoUrl: data.photo_url,
      createdAt: data.created_at,
    }
    return apiSuccess(review, 201)
  }

  const fallback: CommunityReview = {
    id: `rev-${Date.now()}`,
    userId,
    authorName,
    placeName,
    rating,
    comment,
    photoUrl,
    createdAt: new Date().toISOString(),
  }
  fallbackReviews.unshift(fallback)
  return apiSuccess(fallback, 201)
})
