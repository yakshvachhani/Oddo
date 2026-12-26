'use client'

// ============================================================
// ItineraryView Component (Read-Only Itinerary Presentation)
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState } from 'react'
import {
  Calendar,
  MapPin,
  Clock,
  Star,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Layers,
} from 'lucide-react'
import type { ItineraryDay, ActivityCategory } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { formatDisplayDate, formatLongDate, formatTimeRange, formatDuration } from '@/lib/utils/date'
import { CATEGORY_ICONS, CATEGORY_BG_GRADIENTS } from './ItineraryItemCard'

interface ItineraryViewProps {
  days: ItineraryDay[]
  tripTitle?: string
  readOnly?: boolean
}

export function ItineraryView({ days }: ItineraryViewProps) {
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({})

  const toggleDay = (dayId: string) => {
    setExpandedDays((prev) => ({
      ...prev,
      [dayId]: prev[dayId] === undefined ? false : !prev[dayId],
    }))
  }

  const expandAll = () => {
    const all: Record<string, boolean> = {}
    days.forEach((d) => {
      all[d.id] = true
    })
    setExpandedDays(all)
  }

  const collapseAll = () => {
    const all: Record<string, boolean> = {}
    days.forEach((d) => {
      all[d.id] = false
    })
    setExpandedDays(all)
  }

  return (
    <div className="space-y-6">
      {/* View Toolbar */}
      <div className="print:hidden flex items-center justify-between bg-white p-4 rounded-xl border border-[#EAE5DA]/80 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#252A31]">
            {days.length} Days Schedule
          </span>
          <span className="text-xs text-muted">•</span>
          <span className="text-xs text-muted">
            {days.reduce((acc, d) => acc + d.items.length, 0)} Total Activities
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="text-xs font-medium text-muted hover:text-[#14243A] hover:bg-[#F1EDE4] px-2.5 py-1 rounded-md transition-colors"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="text-xs font-medium text-muted hover:text-[#14243A] hover:bg-[#F1EDE4] px-2.5 py-1 rounded-md transition-colors"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Days Stack */}
      <div className="space-y-4">
        {days.map((day) => {
          const isExpanded = expandedDays[day.id] !== false

          return (
            <div
              key={day.id}
              className="rounded-2xl border border-[#EAE5DA]/80 bg-white shadow-sm overflow-hidden print:overflow-visible"
            >
              {/* Day Header */}
              <div
                onClick={() => toggleDay(day.id)}
                className="flex items-center justify-between p-4 sm:p-5 cursor-pointer bg-[#F8F6F1]/60 hover:bg-[#F8F6F1] transition-colors border-b border-[#EAE5DA]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center justify-center h-11 w-11 rounded-xl bg-gradient-to-br from-primary-600 to-primary-700 text-white font-bold shadow-sm shrink-0">
                    <span className="text-xs uppercase tracking-wider text-primary-100 font-medium">Day</span>
                    <span className="text-base leading-none">{day.dayNumber}</span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[#14243A]">
                      {formatLongDate(day.date)}
                    </h3>
                    {day.city && (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <MapPin className="h-3.5 w-3.5 text-[#14243A]" />
                        <span className="text-xs font-semibold text-[#263F5B]">
                          {day.city.name}, {day.city.country}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium bg-[#F1EDE4] text-[#252A31] px-2.5 py-1 rounded-lg">
                    {day.items.length} {day.items.length === 1 ? 'activity' : 'activities'}
                  </span>
                  <div className="p-1 rounded-lg text-muted">
                    {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </div>
                </div>
              </div>

              {/* Day Activities */}
              {/* A collapsed day is hidden on screen but still printed */}
                <div className={`p-4 sm:p-6 space-y-4 ${isExpanded ? '' : 'hidden print:block'}`}>
                  {day.items.length === 0 ? (
                    <p className="text-sm text-muted italic text-center py-6">
                      No activities planned for this day.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {day.items.map((item) => {
                        const CategoryIcon = CATEGORY_ICONS[item.category as ActivityCategory] || MapPin
                        const gradientClass =
                          CATEGORY_BG_GRADIENTS[item.category as ActivityCategory] ||
                          CATEGORY_BG_GRADIENTS.OTHER

                        return (
                          <div
                            key={item.id}
                            className={`p-4 rounded-xl border border-[#EAE5DA]/80 bg-white shadow-xs border-l-4 print:break-inside-avoid ${gradientClass}`}
                          >
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <Badge activityCategory={item.category as ActivityCategory}>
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

                            <h4 className="text-base font-semibold text-[#14243A]">{item.title}</h4>

                            {item.description && (
                              <p className="mt-1 text-sm text-muted leading-relaxed">
                                {item.description}
                              </p>
                            )}

                            {(item.startTime || item.durationMinutes) && (
                              <div className="mt-2.5 flex items-center gap-3 text-xs text-muted font-medium">
                                {item.startTime && (
                                  <span className="inline-flex items-center gap-1 bg-[#F8F6F1] px-2 py-1 rounded border border-[#EAE5DA]">
                                    <Clock className="h-3.5 w-3.5 text-primary-500" />
                                    {formatTimeRange(item.startTime, item.endTime)}
                                  </span>
                                )}
                                {item.durationMinutes && (
                                  <span>⏱ {formatDuration(item.durationMinutes)}</span>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
