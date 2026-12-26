'use client'

// ============================================================
// ItineraryItemCard Component
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState } from 'react'
import {
  Clock,
  DollarSign,
  Star,
  ChevronUp,
  ChevronDown,
  Edit2,
  Trash2,
  MapPin,
  UtensilsCrossed,
  Mountain,
  Landmark,
  ShoppingBag,
  Heart,
  Plane,
  FileText,
  AlertCircle,
} from 'lucide-react'
import type { ItineraryItem, ActivityCategory } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { formatTimeRange, formatDuration } from '@/lib/utils/date'
import { formatAmount } from '@/lib/utils/budget'

export const CATEGORY_ICONS: Record<ActivityCategory, React.ComponentType<{ className?: string }>> = {
  SIGHTSEEING: Landmark,
  FOOD: UtensilsCrossed,
  ADVENTURE: Mountain,
  CULTURE: Landmark,
  SHOPPING: ShoppingBag,
  WELLNESS: Heart,
  TRANSPORT: Plane,
  OTHER: MapPin,
}

export const CATEGORY_BG_GRADIENTS: Record<ActivityCategory, string> = {
  SIGHTSEEING: 'from-blue-500/10 to-transparent border-l-blue-500',
  FOOD: 'from-amber-500/10 to-transparent border-l-amber-500',
  ADVENTURE: 'from-emerald-500/10 to-transparent border-l-emerald-500',
  CULTURE: 'from-purple-500/10 to-transparent border-l-purple-500',
  SHOPPING: 'from-pink-500/10 to-transparent border-l-pink-500',
  WELLNESS: 'from-teal-500/10 to-transparent border-l-teal-500',
  TRANSPORT: 'from-indigo-500/10 to-transparent border-l-indigo-500',
  OTHER: 'from-slate-500/10 to-transparent border-l-slate-400',
}

interface ItineraryItemCardProps {
  item: ItineraryItem
  currency?: string
  isFirst?: boolean
  isLast?: boolean
  onEdit?: (item: ItineraryItem) => void
  onDelete?: (itemId: string) => void
  onMoveUp?: (itemId: string) => void
  onMoveDown?: (itemId: string) => void
  readOnly?: boolean
}

export function ItineraryItemCard({
  item,
  currency = 'USD',
  isFirst = false,
  isLast = false,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  readOnly = false,
}: ItineraryItemCardProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const CategoryIcon = CATEGORY_ICONS[item.category] || MapPin
  const gradientClass = CATEGORY_BG_GRADIENTS[item.category] || CATEGORY_BG_GRADIENTS.OTHER

  const handleDelete = async () => {
    if (!onDelete) return
    setIsDeleting(true)
    try {
      await onDelete(item.id)
    } finally {
      setIsDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  return (
    <div
      className={`
        group relative rounded-xl border border-[#EAE5DA]/80 bg-white shadow-sm hover:shadow-md
        transition-all duration-200 overflow-hidden border-l-4 ${gradientClass}
      `}
    >
      <div className="p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          {/* Main Info */}
          <div className="flex-1 min-w-0 w-full">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <Badge activityCategory={item.category} className="flex items-center gap-1 font-medium">
                <CategoryIcon className="h-3 w-3" />
                <span>{item.category}</span>
              </Badge>

              {item.activity?.rating && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-[#C6A66B]/15 px-2 py-0.5 rounded-full border border-amber-200/60">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                  {parseFloat(item.activity.rating).toFixed(1)}
                </span>
              )}
            </div>

            <h4 className="text-base font-semibold text-[#14243A] leading-snug group-hover:text-[#14243A] transition-colors">
              {item.title}
            </h4>

            {item.description && (
              <p className="mt-1 text-sm text-muted line-clamp-2 leading-relaxed">
                {item.description}
              </p>
            )}

            {/* Time & Duration & Cost details */}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted">
              {(item.startTime || item.endTime) && (
                <div className="inline-flex items-center gap-1.5 bg-[#F8F6F1] px-2.5 py-1 rounded-md text-[#252A31] border border-[#EAE5DA]/60">
                  <Clock className="h-3.5 w-3.5 text-primary-500 shrink-0" />
                  <span>{formatTimeRange(item.startTime, item.endTime)}</span>
                </div>
              )}

              {item.durationMinutes && (
                <div className="inline-flex items-center gap-1 text-muted bg-[#F8F6F1] px-2.5 py-1 rounded-md border border-[#EAE5DA]/60">
                  <span>⏱ {formatDuration(item.durationMinutes)}</span>
                </div>
              )}

              {item.estimatedCost && parseFloat(item.estimatedCost) > 0 ? (
                <div className="inline-flex items-center gap-1 text-[#4D5D4C] bg-[#879786]/15 px-2.5 py-1 rounded-md border border-emerald-200/60 font-semibold">
                  <DollarSign className="h-3.5 w-3.5 text-sage-ink shrink-0" />
                  <span>{formatAmount(item.estimatedCost, item.currency || currency)}</span>
                </div>
              ) : (
                <span className="text-muted text-xs py-1">Free / Included</span>
              )}
            </div>

            {/* Notes */}
            {item.notes && (
              <div className="mt-2.5 flex items-start gap-1.5 text-xs text-muted bg-[#C6A66B]/10 p-2 rounded-lg border border-amber-100/80">
                <FileText className="h-3.5 w-3.5 text-[#A8894F] shrink-0 mt-0.5" />
                <span className="italic">{item.notes}</span>
              </div>
            )}
          </div>

          {/* Action buttons (if not read-only) */}
          {!readOnly && (
            <div className="flex shrink-0 items-center justify-end gap-1 border-t border-sand pt-2 sm:ml-2 sm:border-0 sm:pt-0">
              {/* Move Up/Down buttons for rock-solid ordering */}
              <div className="mr-auto flex items-center rounded-lg bg-[#F1EDE4] p-0.5 sm:mr-0 lg:flex-col">
                <button
                  type="button"
                  disabled={isFirst}
                  onClick={() => onMoveUp?.(item.id)}
                  title="Move earlier"
                  aria-label="Move item up"
                  className="p-1 inline-flex items-center justify-center rounded text-muted hover:text-[#14243A] hover:bg-white disabled:opacity-30 disabled:pointer-events-none transition-all"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={isLast}
                  onClick={() => onMoveDown?.(item.id)}
                  title="Move later"
                  aria-label="Move item down"
                  className="p-1 inline-flex items-center justify-center rounded text-muted hover:text-[#14243A] hover:bg-white disabled:opacity-30 disabled:pointer-events-none transition-all"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              {/* Edit Button */}
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  title="Edit item"
                  aria-label="Edit item"
                  className="inline-flex items-center justify-center p-2 rounded-lg text-muted hover:text-[#14243A] hover:bg-[#F8F6F1] transition-colors"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
              )}

              {/* Delete Button */}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  title="Delete item"
                  aria-label="Delete item"
                  className="inline-flex items-center justify-center p-2 rounded-lg text-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Delete Confirmation Overlay */}
        {showDeleteConfirm && (
          <div className="mt-3 p-3 bg-red-50 rounded-lg border border-red-200 flex flex-wrap items-center justify-between gap-2 animate-fadeIn">
            <div className="flex items-center gap-2 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
              <span>Remove this activity from the day?</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-2.5 py-1 text-xs font-medium text-muted bg-white border border-[#EAE5DA] rounded-md hover:bg-[#F8F6F1]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-75 flex items-center gap-1"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
