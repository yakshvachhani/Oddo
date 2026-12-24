'use client'

// ============================================================
// TimelineView Component (Vertical Chronological Schedule)
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState } from 'react'
import {
  Clock,
  MapPin,
  DollarSign,
  Star,
  Sparkles,
  Calendar,
  CalendarPlus,
  Layers,
  Search,
} from 'lucide-react'
import type { ItineraryDay, ActivityCategory } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { formatLongDate, formatDisplayDate, formatTimeRange, formatDuration } from '@/lib/utils/date'
import { formatAmount } from '@/lib/utils/budget'
import { buildGoogleCalendarUrl, itineraryItemToEvent } from '@/lib/utils/calendarExport'
import { CATEGORY_ICONS, CATEGORY_BG_GRADIENTS } from '@/features/itinerary/components/ItineraryItemCard'

interface TimelineViewProps {
  days: ItineraryDay[]
  currency?: string
  selectedDayNumber?: number | null
}

const CATEGORIES: ActivityCategory[] = [
  'SIGHTSEEING',
  'FOOD',
  'ADVENTURE',
  'CULTURE',
  'SHOPPING',
  'WELLNESS',
  'TRANSPORT',
  'OTHER',
]

export function TimelineView({ days, currency = 'USD', selectedDayNumber }: TimelineViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')

  return (
    <div className="space-y-6">
      {/* Category Filter Toolbar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 bg-white p-3 rounded-xl border border-[#EAE5DA]/80 shadow-sm no-scrollbar text-xs">
        <button
          type="button"
          onClick={() => setSelectedCategory('ALL')}
          className={`px-3 py-1.5 rounded-full font-semibold transition-colors shrink-0 ${
            selectedCategory === 'ALL'
              ? 'bg-[#14243A] text-white'
              : 'bg-[#F1EDE4] text-[#77808C] hover:bg-slate-200'
          }`}
        >
          All Activities
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-full font-medium transition-colors shrink-0 ${
              selectedCategory === cat
                ? 'bg-[#14243A] text-white'
                : 'bg-[#F1EDE4] text-[#77808C] hover:bg-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Vertical Timeline */}
      <div className="space-y-8">
        {days.map((day) => {
          const isSelected = selectedDayNumber === day.dayNumber
          const filteredItems = day.items.filter((it) => {
            if (selectedCategory !== 'ALL' && it.category !== selectedCategory) return false
            return true
          })

          return (
            <div
              key={day.id}
              id={`timeline-day-${day.dayNumber}`}
              className={`
                rounded-2xl border bg-white p-5 sm:p-6 shadow-sm transition-all duration-300
                ${
                  isSelected
                    ? 'border-[#263F5B] ring-2 ring-primary-500/20 bg-[#F8F6F1]/10'
                    : 'border-[#EAE5DA]/80'
                }
              `}
            >
              {/* Day Header Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EAE5DA]">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center justify-center h-11 w-11 rounded-xl bg-gradient-to-br from-primary-600 to-primary-700 text-white font-bold shadow-sm shrink-0">
                    <span className="text-[9px] uppercase tracking-wider text-primary-100 font-semibold">Day</span>
                    <span className="text-base leading-none">{day.dayNumber}</span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[#14243A]">
                      {formatLongDate(day.date)}
                    </h3>
                    <p className="text-xs text-[#77808C] font-medium">
                      {formatDisplayDate(day.date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {day.city && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#263F5B] bg-[#F8F6F1] px-2.5 py-1 rounded-full border border-primary-200/60">
                      <MapPin className="h-3 w-3 text-[#14243A]" />
                      {day.city.name}, {day.city.country}
                    </span>
                  )}
                  <span className="text-xs font-medium bg-[#F1EDE4] text-[#252A31] px-2.5 py-1 rounded-lg">
                    {filteredItems.length} activities
                  </span>
                </div>
              </div>

              {/* Day Notes if any */}
              {day.notes && (
                <div className="mt-3 p-2.5 bg-[#C6A66B]/10 border border-amber-200/60 rounded-xl text-xs text-amber-900 italic">
                  💡 {day.notes}
                </div>
              )}

              {/* Activities Timeline Stream */}
              <div className="mt-6 relative pl-6 sm:pl-8 before:absolute before:left-2.5 sm:before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {filteredItems.length === 0 ? (
                  <p className="text-xs text-[#77808C] italic py-4">
                    {selectedCategory === 'ALL'
                      ? 'No activities scheduled for this day.'
                      : `No ${selectedCategory.toLowerCase()} activities scheduled for this day.`}
                  </p>
                ) : (
                  <div className="space-y-6">
                    {filteredItems.map((item) => {
                      const CatIcon = CATEGORY_ICONS[item.category as ActivityCategory] || MapPin
                      const gradientClass =
                        CATEGORY_BG_GRADIENTS[item.category as ActivityCategory] ||
                        CATEGORY_BG_GRADIENTS.OTHER

                      return (
                        <div key={item.id} className="relative group">
                          {/* Timeline node icon */}
                          <div className="absolute -left-6 sm:-left-8 top-1.5 h-6 w-6 rounded-full bg-white border-2 border-[#263F5B] shadow-sm flex items-center justify-center text-[#14243A]">
                            <CatIcon className="h-3 w-3" />
                          </div>

                          {/* Activity Card */}
                          <div
                            className={`p-4 rounded-xl border border-[#EAE5DA]/80 bg-white shadow-xs hover:shadow-sm transition-all border-l-4 ${gradientClass}`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              {/* Title & Category */}
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge activityCategory={item.category as ActivityCategory}>
                                  <CatIcon className="h-3 w-3" />
                                  <span>{item.category}</span>
                                </Badge>

                                {item.activity?.rating && (
                                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-700 bg-[#C6A66B]/15 px-1.5 py-0.5 rounded border border-amber-200">
                                    <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                                    {parseFloat(item.activity.rating).toFixed(1)}
                                  </span>
                                )}

                                <h4 className="text-sm font-bold text-[#14243A] group-hover:text-[#14243A] transition-colors">
                                  {item.title}
                                </h4>
                              </div>

                              {/* Time and cost pills */}
                              <div className="flex items-center gap-2 text-xs font-medium shrink-0">
                                {(item.startTime || item.endTime) && (
                                  <span className="inline-flex items-center gap-1 bg-[#F8F6F1] text-[#252A31] px-2 py-0.5 rounded border border-[#EAE5DA]">
                                    <Clock className="h-3 w-3 text-primary-500" />
                                    {formatTimeRange(item.startTime, item.endTime)}
                                  </span>
                                )}

                                {item.estimatedCost && parseFloat(item.estimatedCost) > 0 ? (
                                  <span className="font-bold text-[#4D5D4C] bg-[#879786]/15 px-2 py-0.5 rounded border border-emerald-200">
                                    {formatAmount(item.estimatedCost, item.currency || currency)}
                                  </span>
                                ) : (
                                  <span className="text-[#77808C] text-xs">Free</span>
                                )}
                              </div>
                            </div>

                            {/* Description */}
                            {item.description && (
                              <p className="text-xs text-[#77808C] mt-2 leading-relaxed">
                                {item.description}
                              </p>
                            )}

                            <a
                              href={buildGoogleCalendarUrl(itineraryItemToEvent({
                                id: item.id,
                                title: item.title,
                                date: day.date,
                                startTime: item.startTime,
                                endTime: item.endTime,
                                durationMinutes: item.durationMinutes,
                                description: item.description,
                              }))}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold text-[#14243A] hover:underline"
                            >
                              <CalendarPlus className="h-3 w-3 text-[#C6A66B]" />
                              Add to Google Calendar
                            </a>

                            {/* Duration or Notes */}
                            {(item.durationMinutes || item.notes) && (
                              <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-[#77808C]">
                                {item.durationMinutes && (
                                  <span>⏱ Estimated: {formatDuration(item.durationMinutes)}</span>
                                )}
                                {item.notes && <span className="italic">💡 {item.notes}</span>}
                              </div>
                            )}
                          </div>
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
