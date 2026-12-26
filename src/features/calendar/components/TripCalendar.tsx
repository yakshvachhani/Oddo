'use client'

// ============================================================
// TripCalendar Component (Month Grid Calendar View)
// Owner: Dhruv (Itinerary + UI/UX + QA Developer)
// ============================================================

import React, { useState } from 'react'
import {
  format,
  parseISO,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isWithinInterval,
  addMonths,
  subMonths,
  isValid,
} from 'date-fns'
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  MapPin,
  Clock,
  DollarSign,
  Sparkles,
} from 'lucide-react'
import type { ItineraryDay } from '@/types'
import { Button } from '@/components/ui/Button'
import { formatAmount } from '@/lib/utils/budget'

interface TripCalendarProps {
  days: ItineraryDay[]
  startDate: string
  endDate: string
  currency?: string
  onSelectDay?: (dayNumber: number) => void
}

export function TripCalendar({
  days,
  startDate,
  endDate,
  currency = 'USD',
  onSelectDay,
}: TripCalendarProps) {
  const initialDate = isValid(parseISO(startDate)) ? parseISO(startDate) : new Date()
  const [currentMonth, setCurrentMonth] = useState<Date>(initialDate)

  const tripStart = parseISO(startDate)
  const tripEnd = parseISO(endDate)

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(monthStart)
  const calendarStart = startOfWeek(monthStart)
  const calendarEnd = endOfWeek(monthEnd)

  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd })

  // Map of date string "YYYY-MM-DD" -> ItineraryDay
  const daysByDate = React.useMemo(() => {
    const map = new Map<string, ItineraryDay>()
    days.forEach((d) => {
      map.set(d.date, d)
    })
    return map
  }, [days])

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1))
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1))
  const jumpToTrip = () => setCurrentMonth(initialDate)

  const weekDayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <div className="rounded-2xl border border-[#EAE5DA]/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
      {/* Calendar Header & Month Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EAE5DA]">
        <div>
          <h3 className="text-lg font-bold text-[#14243A] flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-[#14243A]" />
            <span>{format(currentMonth, 'MMMM yyyy')}</span>
          </h3>
          <p className="text-sm text-muted mt-0.5">
            Trip duration: {format(tripStart, 'MMM d')} – {format(tripEnd, 'MMM d, yyyy')} ({days.length} days)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={jumpToTrip} className="h-8 text-xs font-semibold px-2.5">
            Trip Month
          </Button>

          <div className="flex items-center rounded-lg border border-[#EAE5DA] p-0.5 bg-[#F8F6F1]">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-md text-muted hover:text-[#14243A] hover:bg-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-md text-muted hover:text-[#14243A] hover:bg-white transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Weekday Header */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-semibold text-muted uppercase sm:tracking-wider">
        {weekDayHeaders.map((dayName) => (
          <div key={dayName} className="py-1">
            {dayName}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {calendarDays.map((date) => {
          const dateStr = format(date, 'yyyy-MM-dd')
          const isCurrentMonth = isSameMonth(date, currentMonth)
          const isToday = isSameDay(date, new Date())

          const isInTrip =
            isValid(tripStart) &&
            isValid(tripEnd) &&
            isWithinInterval(date, { start: tripStart, end: tripEnd })

          const itineraryDay = daysByDate.get(dateStr)
          const isStartDay = isSameDay(date, tripStart)
          const isEndDay = isSameDay(date, tripEnd)

          const dayCost = itineraryDay
            ? itineraryDay.items.reduce(
                (sum, it) => sum + (it.estimatedCost ? parseFloat(it.estimatedCost) : 0),
                0
              )
            : 0

          return (
            <div
              key={dateStr}
              {...(itineraryDay && onSelectDay
                ? {
                    role: 'button',
                    tabIndex: 0,
                    'aria-label': `Day ${itineraryDay.dayNumber}, ${format(date, 'MMMM d')}: ${itineraryDay.items.length} activities`,
                    onClick: () => onSelectDay(itineraryDay.dayNumber),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelectDay(itineraryDay.dayNumber)
                      }
                    },
                  }
                : {})}
              className={`
                min-h-[56px] sm:min-h-[100px] min-w-0 p-1 sm:p-2 rounded-xl border flex flex-col items-center sm:items-stretch justify-start gap-1 sm:justify-between transition-all
                ${!isCurrentMonth ? 'bg-[#F8F6F1] border-transparent' : 'bg-white'}
                ${
                  isInTrip
                    ? 'border-primary-300 bg-[#F8F6F1]/30 hover:bg-[#F8F6F1]/70 hover:shadow-sm cursor-pointer ring-1 ring-primary-200/50'
                    : 'border-[#EAE5DA] hover:bg-[#F8F6F1]'
                }
                ${isToday ? 'ring-2 ring-amber-400' : ''}
              `}
            >
              {/* Top date row */}
              <div className="flex items-center justify-between">
                <span
                  className={`
                    text-xs font-bold h-6 w-6 rounded-full flex items-center justify-center
                    ${
                      isInTrip
                        ? 'bg-[#14243A] text-white'
                        : isToday
                        ? 'bg-amber-400 text-[#14243A] font-black'
                        : isCurrentMonth
                        ? 'text-[#252A31]'
                        : 'text-muted font-normal'
                    }
                  `}
                >
                  {format(date, 'd')}
                </span>

                {itineraryDay && (
                  <span className="hidden sm:inline text-xs font-bold text-[#263F5B] bg-primary-100/80 px-1.5 py-0.2 rounded">
                    D{itineraryDay.dayNumber}
                  </span>
                )}
              </div>

              {/* Phones: one dot per activity; tap the day for the details below */}
              {itineraryDay && itineraryDay.items.length > 0 && (
                <div className="flex justify-center gap-0.5 sm:hidden" aria-hidden="true">
                  {itineraryDay.items.slice(0, 4).map((it) => (
                    <span key={it.id} className="h-1.5 w-1.5 rounded-full bg-gold" />
                  ))}
                </div>
              )}

              {/* In-Trip Details */}
              {isInTrip && itineraryDay && (
                <div className="hidden sm:block mt-1 space-y-1 overflow-hidden">
                  {/* City Name */}
                  {itineraryDay.city && (
                    <div className="flex items-center gap-0.5 text-xs font-semibold text-primary-800 truncate">
                      <MapPin className="h-2.5 w-2.5 shrink-0 text-[#14243A]" />
                      <span className="truncate">{itineraryDay.city.name}</span>
                    </div>
                  )}

                  {/* Activities count badge */}
                  <div className="flex items-center justify-between text-xs text-muted font-medium">
                    <span>{itineraryDay.items.length} acts</span>
                    {dayCost > 0 && (
                      <span className="font-bold text-[#4D5D4C]">
                        {formatAmount(dayCost, currency)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Start / End Labels */}
              {isStartDay && (
                <div className="hidden sm:block text-xs font-extrabold text-[#14243A] uppercase tracking-tighter text-center">
                  Start
                </div>
              )}
              {isEndDay && !isStartDay && (
                <div className="hidden sm:block text-xs font-extrabold text-purple-700 uppercase tracking-tighter text-center">
                  End
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Calendar Legend */}
      <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-[#EAE5DA] text-xs text-muted">
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-full bg-[#14243A]" />
          <span>Trip Days</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-full bg-amber-400" />
          <span>Today</span>
        </div>
        <div className="flex items-center gap-1.5 sm:hidden">
          <span className="h-1.5 w-1.5 rounded-full bg-gold" />
          <span>Activity</span>
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          <span className="text-[#14243A] font-bold">D#</span>
          <span>Trip Day Number</span>
        </div>
      </div>
    </div>
  )
}
