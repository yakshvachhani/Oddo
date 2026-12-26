import * as React from 'react'
import { twMerge } from 'tailwind-merge'
import { TRIP_STATUS_LABELS, type TripStatus, type ActivityCategory } from '@/types'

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
  default:  'bg-[#F8F6F1] text-[#252A31] border border-[#EAE5DA]',
  primary:  'bg-[#14243A]/10 text-[#14243A] border border-[#14243A]/15',
  success:  'bg-[#879786]/15 text-[#4D5D4C] border border-[#879786]/25',
  warning:  'bg-[#C6A66B]/15 text-gold-ink border border-[#C6A66B]/30',
  danger:   'bg-red-50 text-red-800 border border-red-200',
  purple:   'bg-[#263F5B]/10 text-[#263F5B] border border-[#263F5B]/20',
  orange:   'bg-[#C6A66B]/15 text-gold-ink border border-[#C6A66B]/25',
  teal:     'bg-[#879786]/15 text-[#4D5D4C] border border-[#879786]/25',
  pink:     'bg-[#F6F0E4] text-gold-ink border border-[#EAE5DA]',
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
      className={twMerge(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium tracking-wide',
        VARIANT_CLASSES[resolvedVariant],
        className
      )}
      {...props}
    >
      {children ?? (tripStatus && TRIP_STATUS_LABELS[tripStatus])}
    </span>
  )
}
