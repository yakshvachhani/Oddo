// ============================================================
// POST   /api/trips/[tripId]/cover — Upload trip cover image
// DELETE /api/trips/[tripId]/cover — Remove trip cover image
// Feature 8: Supabase Storage upload (`trip-covers` bucket)
// ============================================================

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  requireTripAccess,
  withErrorHandler,
  apiSuccess,
  ApiError,
} from '@/lib/auth/helpers'
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from '@/lib/supabase/server'
import {
  STORAGE_BUCKETS,
  validateImageUpload,
  buildStorageObjectPath,
  extractStoragePathFromPublicUrl,
} from '@/lib/storage/upload'
import type { Trip } from '@/types'

function getStorageClient() {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return createSupabaseAdminClient()
  }
  return null
}

function serializeTrip(trip: {
  id: string; userId: string; title: string; description: string | null
  coverImageUrl: string | null; status: string; startDate: Date; endDate: Date
  totalBudget: object | null; currency: string; createdAt: Date; updatedAt: Date
}): Trip {
  return {
    id: trip.id,
    userId: trip.userId,
    title: trip.title,
    description: trip.description,
    coverImageUrl: trip.coverImageUrl,
    status: trip.status as Trip['status'],
    startDate: trip.startDate.toISOString().split('T')[0],
    endDate: trip.endDate.toISOString().split('T')[0],
    totalBudget: trip.totalBudget ? trip.totalBudget.toString() : null,
    currency: trip.currency,
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
  }
}

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'EDITOR')

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      throw new ApiError(500, 'Supabase Storage is not configured on this server.')
    }

    const existingTrip = await prisma.trip.findUnique({
      where: { id: params.tripId },
      select: { id: true, coverImageUrl: true },
    })
    if (!existingTrip) throw new ApiError(404, 'Trip not found.')

    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      throw new ApiError(400, 'Please select an image file to upload.')
    }

    const arrayBuffer = await file.arrayBuffer()
    const bytes = new Uint8Array(arrayBuffer)
    const validation = validateImageUpload(file.type, file.size, bytes)
    if (!validation.ok) {
      throw new ApiError(400, validation.error)
    }

    const objectPath = buildStorageObjectPath(params.tripId, validation.extension)
    const supabase = getStorageClient() ?? (await createSupabaseServerClient())

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKETS.TRIP_COVERS)
      .upload(objectPath, bytes, {
        contentType: validation.mimeType,
        cacheControl: '3600',
        upsert: false,
      })

    if (uploadError) {
      throw new ApiError(
        502,
        `Failed to upload cover image: ${uploadError.message}. Ensure the "${STORAGE_BUCKETS.TRIP_COVERS}" bucket exists.`
      )
    }

    const { data: publicUrlData } = supabase.storage
      .from(STORAGE_BUCKETS.TRIP_COVERS)
      .getPublicUrl(objectPath)

    const publicUrl = publicUrlData.publicUrl

    const updatedTrip = await prisma.trip.update({
      where: { id: params.tripId },
      data: { coverImageUrl: publicUrl },
    })

    // Best-effort cleanup of old cover image in the same bucket
    const previousPath = extractStoragePathFromPublicUrl(
      existingTrip.coverImageUrl,
      STORAGE_BUCKETS.TRIP_COVERS
    )
    if (
      previousPath &&
      previousPath.startsWith(`${params.tripId}/`) &&
      previousPath !== objectPath
    ) {
      await supabase.storage
        .from(STORAGE_BUCKETS.TRIP_COVERS)
        .remove([previousPath])
        .catch(() => {})
    }

    return apiSuccess({ url: publicUrl, path: objectPath, trip: serializeTrip(updatedTrip) }, 201)
  }
)

export const DELETE = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    await requireTripAccess(request, params.tripId, 'EDITOR')

    const existingTrip = await prisma.trip.findUnique({
      where: { id: params.tripId },
      select: { id: true, coverImageUrl: true },
    })
    if (!existingTrip) throw new ApiError(404, 'Trip not found.')

    const updatedTrip = await prisma.trip.update({
      where: { id: params.tripId },
      data: { coverImageUrl: null },
    })

    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const previousPath = extractStoragePathFromPublicUrl(
        existingTrip.coverImageUrl,
        STORAGE_BUCKETS.TRIP_COVERS
      )
      if (previousPath && previousPath.startsWith(`${params.tripId}/`)) {
        const supabase = getStorageClient() ?? (await createSupabaseServerClient())
        await supabase.storage
          .from(STORAGE_BUCKETS.TRIP_COVERS)
          .remove([previousPath])
          .catch(() => {})
      }
    }

    return apiSuccess({ trip: serializeTrip(updatedTrip) })
  }
)
