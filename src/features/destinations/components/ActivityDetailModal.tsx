'use client'

import * as React from 'react'
import {
  Star,
  Clock,
  MapPin,
  Plus,
  DollarSign,
  Compass,
  Check,
  Building,
  Info,
} from 'lucide-react'
import type { Activity } from '@/types'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { CATEGORY_ICONS } from './ActivityCard'
import { formatAmount } from '@/lib/utils/budget'

export interface ActivityDetailModalProps {
  isOpen: boolean
  onClose: () => void
  activity: Activity | null
  onAddToTrip?: (activity: Activity) => void
  onAddToItinerary?: (activity: Activity) => void
}

function formatDuration(minutes?: number | null): string {
  if (!minutes || minutes <= 0) return 'Flexible'
  if (minutes < 60) return `${minutes} minutes`
  const hours = Math.floor(minutes / 60)
  const remainingMins = minutes % 60
  if (remainingMins === 0) return `${hours} hr${hours > 1 ? 's' : ''}`
  return `${hours} hr${hours > 1 ? 's' : ''} ${remainingMins} min`
}

export function ActivityDetailModal({
  isOpen,
  onClose,
  activity,
  onAddToTrip,
  onAddToItinerary,
}: ActivityDetailModalProps) {
  const [imageError, setImageError] = React.useState(false)

  if (!activity) return null

  const CategoryIcon = CATEGORY_ICONS[activity.category] || MapPin
  const parsedCost = activity.estimatedCost ? parseFloat(activity.estimatedCost) : null
  const parsedRating = activity.rating ? parseFloat(activity.rating) : null

  const handleAdd = () => {
    if (onAddToItinerary) {
      onAddToItinerary(activity)
    } else if (onAddToTrip) {
      onAddToTrip(activity)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={activity.name}
    >
      <div className="space-y-5">
        {/* Activity Image Banner */}
        <div className="relative h-56 -mx-6 -mt-6 overflow-hidden bg-[#14243A]">
          {!imageError && activity.imageUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={activity.imageUrl}
              alt={activity.name}
              onError={() => setImageError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-muted p-4 bg-gradient-to-br from-slate-800 to-slate-900">
              <CategoryIcon className="h-16 w-16 text-primary-400 mb-2" />
              <span className="text-sm font-bold tracking-wider text-slate-200 uppercase">
                {activity.category}
              </span>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />

          {/* Floating Badges */}
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
            <Badge activityCategory={activity.category} className="text-xs px-3 py-1 font-semibold">
              <CategoryIcon className="h-3.5 w-3.5 inline mr-1" />
              {activity.category}
            </Badge>

            {parsedRating && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#C6A66B]/15 text-amber-900 border border-amber-200 shadow-md">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                <span>{parsedRating.toFixed(2)} / 5.0</span>
              </span>
            )}
          </div>
        </div>

        {/* Quick Highlights Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-[#F8F6F1] border border-[#EAE5DA]/80 rounded-xl text-center">
          <div className="p-2">
            <p className="text-xs uppercase tracking-wider text-muted font-semibold">Est. Cost</p>
            <p className="text-base font-bold text-[#14243A] mt-0.5">
              {parsedCost && parsedCost > 0 ? (
                <span className="text-sage-ink">{formatAmount(parsedCost, activity.currency || 'USD')}</span>
              ) : (
                <span className="text-sage-ink">Free</span>
              )}
            </p>
          </div>

          <div className="p-2 border-l border-[#EAE5DA]">
            <p className="text-xs uppercase tracking-wider text-muted font-semibold">Duration</p>
            <p className="text-base font-bold text-[#14243A] mt-0.5">
              {formatDuration(activity.durationMinutes)}
            </p>
          </div>

          <div className="p-2 border-l border-[#EAE5DA] col-span-2 sm:col-span-1">
            <p className="text-xs uppercase tracking-wider text-muted font-semibold">Currency</p>
            <p className="text-base font-bold text-[#14243A] mt-0.5">
              {activity.currency || 'USD'}
            </p>
          </div>
        </div>

        {/* Address & Location */}
        {activity.address && (
          <div className="flex items-start gap-2.5 p-3 bg-[#F8F6F1]/50 border border-blue-100 rounded-xl text-xs text-[#252A31]">
            <MapPin className="h-4 w-4 text-[#14243A] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#14243A]">Address / Location: </span>
              <span>{activity.address}</span>
            </div>
          </div>
        )}

        {/* Description */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
            About This Activity
          </h4>
          <p className="text-sm text-[#252A31] leading-relaxed whitespace-pre-line">
            {activity.description ||
              'A highly recommended attraction for your travel itinerary. Discover local highlights, memorable sights, and authentic cultural experiences.'}
          </p>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-[#EAE5DA] flex items-center justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>

          {(onAddToTrip || onAddToItinerary) && (
            <Button variant="primary" onClick={handleAdd} className="font-semibold">
              <Plus className="h-4 w-4 mr-1" />
              Add to Itinerary
            </Button>
          )}
        </div>
      </div>
    </Modal>
  )
}
