'use client'

import * as React from 'react'
import {
  Star,
  Clock,
  MapPin,
  Plus,
  Eye,
  DollarSign,
  Landmark,
  UtensilsCrossed,
  Mountain,
  ShoppingBag,
  Heart,
  Plane,
  Sparkles,
} from 'lucide-react'
import type { Activity, ActivityCategory } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

export interface ActivityCardProps {
  activity: Activity
  onAddToItinerary?: (activity: Activity) => void
  onViewDetails?: (activity: Activity) => void
  onAddToTrip?: (activity: Activity) => void
  className?: string
}

// Category Icon Mapping
export const CATEGORY_ICONS: Record<ActivityCategory, React.ComponentType<{ className?: string }>> = {
  SIGHTSEEING: Landmark,
  FOOD: UtensilsCrossed,
  ADVENTURE: Mountain,
  CULTURE: Sparkles,
  SHOPPING: ShoppingBag,
  WELLNESS: Heart,
  TRANSPORT: Plane,
  OTHER: MapPin,
}

// Helper to format duration nicely
function formatDuration(minutes?: number | null): string {
  if (!minutes || minutes <= 0) return ''
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  const remainingMins = minutes % 60
  if (remainingMins === 0) return `${hours}h`
  return `${hours}h ${remainingMins}m`
}

export function ActivityCard({
  activity,
  onAddToItinerary,
  onViewDetails,
  onAddToTrip,
  className = '',
}: ActivityCardProps) {
  const [imageError, setImageError] = React.useState(false)
  const CategoryIcon = CATEGORY_ICONS[activity.category] || MapPin

  const parsedCost = activity.estimatedCost ? parseFloat(activity.estimatedCost) : null
  const parsedRating = activity.rating ? parseFloat(activity.rating) : null
  const formattedDurationStr = formatDuration(activity.durationMinutes)

  const handleAddAction = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onAddToItinerary) {
      onAddToItinerary(activity)
    } else if (onAddToTrip) {
      onAddToTrip(activity)
    }
  }

  return (
    <Card
      noPadding
      className={`group overflow-hidden flex flex-col justify-between border-[#EAE5DA]/90 hover:border-primary-300 hover:shadow-md transition-all duration-200 rounded-2xl bg-white ${className}`}
    >
      {/* Activity Image & Header Badge */}
      <div className="relative h-44 w-full overflow-hidden bg-[#14243A]">
        {!imageError && activity.imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={activity.imageUrl}
            alt={activity.name}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-[#77808C] p-4 bg-gradient-to-br from-slate-800 to-slate-900">
            <CategoryIcon className="h-10 w-10 text-primary-400 mb-1" />
            <span className="text-xs font-semibold text-slate-300 tracking-wider uppercase">
              {activity.category}
            </span>
          </div>
        )}

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
          <Badge
            activityCategory={activity.category}
            className="shadow-sm font-semibold text-[11px] px-2.5 py-0.5 backdrop-blur-md"
          >
            <CategoryIcon className="h-3 w-3 inline mr-1" />
            {activity.category}
          </Badge>

          {parsedRating && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#C6A66B]/15 text-amber-900 border border-amber-200/80 shadow-sm backdrop-blur-md">
              <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
              {parsedRating.toFixed(1)}
            </span>
          )}
        </div>

        {/* Bottom overlay price pill */}
        <div className="absolute bottom-2.5 right-2.5">
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-black/70 text-white backdrop-blur-md border border-white/10 shadow-sm">
            {parsedCost && parsedCost > 0 ? (
              <span className="text-emerald-400">${parsedCost.toFixed(2)}</span>
            ) : (
              <span className="text-emerald-300">Free</span>
            )}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          {/* Title */}
          <h4
            onClick={() => onViewDetails?.(activity)}
            className="text-base font-bold text-[#14243A] hover:text-[#14243A] cursor-pointer transition-colors line-clamp-1"
          >
            {activity.name}
          </h4>

          {/* Address if available */}
          {activity.address && (
            <p className="text-xs text-[#77808C] flex items-center gap-1 mt-0.5 line-clamp-1">
              <MapPin className="h-3 w-3 text-[#77808C] shrink-0" />
              {activity.address}
            </p>
          )}

          {/* Description */}
          <p className="text-xs text-[#77808C] line-clamp-2 mt-1.5 leading-relaxed">
            {activity.description || 'Explore this popular attraction and add it to your travel plans.'}
          </p>
        </div>

        {/* Metadata stats bar */}
        <div className="pt-2 border-t border-[#EAE5DA] flex items-center justify-between text-xs text-[#77808C]">
          <div className="flex items-center gap-3">
            {formattedDurationStr && (
              <span className="inline-flex items-center gap-1 text-[#77808C] font-medium">
                <Clock className="h-3.5 w-3.5 text-[#77808C]" />
                {formattedDurationStr}
              </span>
            )}
            <span className="text-[#77808C] font-medium">
              {activity.currency || 'USD'}
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5">
            {onViewDetails && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onViewDetails(activity)}
                className="h-8 px-2.5 text-xs text-[#77808C] hover:text-[#14243A]"
                aria-label="Quick view activity details"
              >
                <Eye className="h-3.5 w-3.5" />
              </Button>
            )}

            {(onAddToItinerary || onAddToTrip) && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleAddAction}
                className="h-8 px-3 text-xs font-semibold rounded-lg shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add to Trip</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}
