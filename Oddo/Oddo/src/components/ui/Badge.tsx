import * as React from 'react'
import type { TripStatus, ActivityCategory } from '@/types'

type BadgeVariant =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'purple'
  | 'orange'
  | 'teal'
  | 'pink'

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default:  'bg-slate-100 text-slate-700',
  primary:  'bg-blue-100 text-blue-700',
  success:  'bg-green-100 text-green-700',
  warning:  'bg-yellow-100 text-yellow-700',
  danger:   'bg-red-100 text-red-700',
  purple:   'bg-purple-100 text-purple-700',
  orange:   'bg-orange-100 text-orange-700',
  teal:     'bg-teal-100 text-teal-700',
  pink:     'bg-pink-100 text-pink-700',
}

const TRIP_STATUS_VARIANT: Record<TripStatus, BadgeVariant> = {
  DRAFT:     'default',
  PLANNED:   'primary',
  ONGOING:   'success',
  COMPLETED: 'purple',
  CANCELLED: 'danger',
}

const ACTIVITY_CATEGORY_VARIANT: Record<ActivityCategory, BadgeVariant> = {
  SIGHTSEEING: 'primary',
  FOOD:        'orange',
  ADVENTURE:   'success',
  CULTURE:     'purple',
  SHOPPING:    'pink',
  WELLNESS:    'teal',
  TRANSPORT:   'default',
  OTHER:       'default',
}

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  tripStatus?: TripStatus
  activityCategory?: ActivityCategory
}

export function Badge({
  className = '',
  variant,
  tripStatus,
  activityCategory,
  children,
  ...props
}: BadgeProps) {
  const resolvedVariant =
    (tripStatus ? TRIP_STATUS_VARIANT[tripStatus] : undefined) ??
    (activityCategory ? ACTIVITY_CATEGORY_VARIANT[activityCategory] : undefined) ??
    variant ??
    'default'

  return (
    <span
      className={`
        inline-flex items-center gap-1 rounded-full px-2.5 py-0.5
        text-xs font-medium ${VARIANT_CLASSES[resolvedVariant]} ${className}
      `}
      {...props}
    >
      {children}
    </span>
  )
}
