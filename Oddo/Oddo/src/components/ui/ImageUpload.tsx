'use client'

// ============================================================
// Feature 8: Reusable ImageUpload Component
// Client-side validation + preview + upload trigger
// ============================================================

import React, { useRef, useState } from 'react'
import { Upload, Loader2, AlertCircle, Trash2, Image as ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_BYTES = 5 * 1024 * 1024

interface ImageUploadProps {
  currentUrl?: string | null
  label?: string
  hint?: string
  shape?: 'circle' | 'banner'
  onUpload: (file: File) => Promise<void>
  onRemove?: () => Promise<void>
  disabled?: boolean
}

export function ImageUpload({
  currentUrl,
  label = 'Upload Image',
  hint = 'JPEG, PNG, WebP, or GIF up to 5 MB',
  shape = 'banner',
  onUpload,
  onRemove,
  disabled = false,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setError(null)
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please select a JPEG, PNG, WebP, or GIF image.')
      return
    }
    if (file.size > MAX_BYTES) {
      setError('Image must be 5 MB or smaller.')
      return
    }

    setIsUploading(true)
    try {
      await onUpload(file)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setIsUploading(false)
    }
  }

  const handleRemove = async () => {
    if (!onRemove) return
    setError(null)
    setIsRemoving(true)
    try {
      await onRemove()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove image.')
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <div className="space-y-2">
      <div
        className={`flex ${
          shape === 'circle' ? 'items-center gap-4' : 'flex-col gap-3'
        }`}
      >
        {/* Preview */}
        {shape === 'circle' ? (
          <div className="relative h-16 w-16 rounded-full overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center shrink-0">
            {currentUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={currentUrl}
                alt={label}
                className="h-full w-full object-cover"
              />
            ) : (
              <ImageIcon className="h-6 w-6 text-slate-400" />
            )}
            {isUploading && (
              <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
                <Loader2 className="h-5 w-5 text-white animate-spin" />
              </div>
            )}
          </div>
        ) : (
          <div className="relative w-full h-40 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
            {currentUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={currentUrl}
                alt={label}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="text-center text-slate-400 space-y-1">
                <ImageIcon className="h-8 w-8 mx-auto" />
                <p className="text-xs">No cover image uploaded</p>
              </div>
            )}
            {isUploading && (
              <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
                <Loader2 className="h-6 w-6 text-white animate-spin" />
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept={ALLOWED_TYPES.join(',')}
              onChange={handleFileChange}
              className="hidden"
              disabled={disabled || isUploading}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={disabled || isUploading}
              isLoading={isUploading}
              onClick={() => inputRef.current?.click()}
              className="text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              {label}
            </Button>

            {onRemove && currentUrl && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={disabled || isRemoving}
                isLoading={isRemoving}
                onClick={handleRemove}
                className="text-xs text-red-600 hover:bg-red-50 border-red-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </Button>
            )}
          </div>
          {hint && <p className="text-[11px] text-slate-500">{hint}</p>}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
