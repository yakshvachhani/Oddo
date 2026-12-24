'use client'

import React, { useState, useRef } from 'react'
import useSWR from 'swr'
import { Camera, Upload, MapPin, X, AlertCircle, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { apiClient } from '@/lib/api/client'
import type { PlacePhoto } from '@/types'

interface PlacePhotoUploadProps {
  tripId?: string
  /** Viewers can see trip photos but not upload (default true) */
  canUpload?: boolean
  /** The trip owner may delete anyone's photo */
  isOwner?: boolean
  onPhotoUploaded?: (photo: PlacePhoto) => void
}

export function PlacePhotoUpload({ tripId, canUpload = true, isOwner = true, onPhotoUploaded }: PlacePhotoUploadProps) {
  const photosUrl = tripId ? `/api/photos?tripId=${tripId}` : '/api/photos'
  // Signed URLs live ~5 minutes; refresh before they expire
  const { data: photos = [], mutate } = useSWR(photosUrl, (u: string) => apiClient<PlacePhoto[]>(u), {
    refreshInterval: 4 * 60 * 1000,
  })
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleDelete = async (photo: PlacePhoto) => {
    if (!window.confirm(`Delete the photo of "${photo.placeName}"?`)) return
    setError(null)
    setDeletingId(photo.id)
    try {
      await apiClient(`/api/photos/${photo.id}`, { method: 'DELETE' })
      await mutate((prev = []) => prev.filter((p) => p.id !== photo.id), { revalidate: false })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete photo.')
    } finally {
      setDeletingId(null)
    }
  }
  const [placeName, setPlaceName] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5MB or smaller.')
      return
    }

    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const clearSelection = () => {
    setSelectedFile(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile) {
      setError('Please choose a photo first.')
      return
    }

    setError(null)
    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('placeName', placeName.trim() || 'Visited Place')
      if (tripId) formData.append('tripId', tripId)

      const res = await fetch('/api/photos/upload', {
        method: 'POST',
        body: formData,
      })
      const json = await res.json()

      if (!res.ok || json.error) {
        throw new Error(json.error || 'Upload failed.')
      }

      const uploaded: PlacePhoto = json.data
      await mutate((prev = []) => [uploaded, ...prev], { revalidate: false })
      onPhotoUploaded?.(uploaded)
      setPlaceName('')
      clearSelection()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to upload photo.')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-[#EAE5DA] shadow-luxury p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-[#14243A] text-[#C6A66B] flex items-center justify-center shrink-0">
          <Camera className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-serif text-xl font-semibold text-[#14243A]">
            Place Memories & Photos
          </h3>
          <p className="text-xs text-[#77808C]">
            Upload photos of places you&apos;ve visited during your journey.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {canUpload && (
      <form onSubmit={handleUpload} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <Input
            label="Place Name"
            placeholder="e.g. Shibuya Crossing, Tokyo"
            value={placeName}
            onChange={(e) => setPlaceName(e.target.value)}
            leftIcon={<MapPin className="h-4 w-4" />}
          />

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic"
              onChange={handleFileChange}
              className="hidden"
              id="place-photo-input"
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              className="w-full"
            >
              <Upload className="h-4 w-4" />
              <span>{selectedFile ? selectedFile.name : 'Choose Photo'}</span>
            </Button>
          </div>
        </div>

        {previewUrl && (
          <div className="relative w-full max-w-xs rounded-xl overflow-hidden border border-[#EAE5DA]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Preview" className="h-44 w-full object-cover" />
            <button
              type="button"
              onClick={clearSelection}
              aria-label="Remove selected photo"
              className="absolute top-2 right-2 h-7 w-7 rounded-full bg-[#14243A]/80 text-white flex items-center justify-center hover:bg-[#14243A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <Button type="submit" variant="primary" isLoading={isUploading} disabled={!selectedFile}>
          <Camera className="h-4 w-4 text-[#C6A66B]" />
          <span>Upload Place Photo</span>
        </Button>
      </form>
      )}
      {!canUpload && (
        <p className="text-xs text-[#77808C]">You have view-only access: you can see this trip&apos;s photos but not add or remove them.</p>
      )}

      {photos.length > 0 && (
        <div className="pt-4 border-t border-[#EAE5DA] grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="group rounded-xl border border-[#EAE5DA] overflow-hidden bg-[#F8F6F1]"
            >
              {photo.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={photo.url}
                  alt={photo.placeName}
                  className="h-32 w-full object-cover group-hover:scale-[1.03] transition-transform"
                />
              ) : (
                <div className="h-32 w-full flex items-center justify-center text-[11px] text-[#77808C]">
                  Preview unavailable
                </div>
              )}
              <div className="p-2.5 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#14243A] truncate">{photo.placeName}</p>
                {canUpload && (isOwner || photo.uploadedByMe) && (<button
                  type="button"
                  onClick={() => handleDelete(photo)}
                  disabled={deletingId === photo.id}
                  aria-label={`Delete photo of ${photo.placeName}`}
                  className="p-1 text-[#77808C] hover:text-red-600 disabled:opacity-50 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
