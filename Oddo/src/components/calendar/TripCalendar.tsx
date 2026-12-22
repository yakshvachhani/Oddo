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
import type { DayWeather } from '@/types/weather'
import { Button } from '@/components/ui/Button'
import { WeatherBadge } from '@/components/weather/WeatherBadge'
import { formatAmount } from '@/lib/utils/budget'

interface TripCalendarProps {
  days: ItineraryDay[]
  startDate: string
  endDate: string
  currency?: string
  weatherByDayId?: Record<string, DayWeather>
  onSelectDay?: (dayNumber: number) => void
}

export function TripCalendar({
  days,
  startDate,
  endDate,
  currency = 'USD',
  weatherByDayId,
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
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
      {/* Calendar Header & Month Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-primary-600" />
            <span>{format(currentMonth, 'MMMM yyyy')}</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Trip duration: {format(tripStart, 'MMM d')} – {format(tripEnd, 'MMM d, yyyy')} ({days.length} days)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={jumpToTrip} className="h-8 text-xs font-semibold px-2.5">
            Trip Month
          </Button>

          <div className="flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-white transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Weekday Header */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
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
              onClick={() => {
                if (itineraryDay && onSelectDay) {
                  onSelectDay(itineraryDay.dayNumber)
                }
              }}
              className={`
                min-h-[75px] sm:min-h-[100px] p-1.5 sm:p-2 rounded-xl border flex flex-col justify-between transition-all
                ${!isCurrentMonth ? 'opacity-30 bg-slate-50 border-slate-100' : 'bg-white'}
                ${
                  isInTrip
                    ? 'border-primary-300 bg-primary-50/30 hover:bg-primary-50/70 hover:shadow-sm cursor-pointer ring-1 ring-primary-200/50'
                    : 'border-slate-100 hover:bg-slate-50'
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
                        ? 'bg-primary-600 text-white'
                        : isToday
                        ? 'bg-amber-400 text-slate-900 font-black'
                        : 'text-slate-700'
                    }
                  `}
                >
                  {format(date, 'd')}
                </span>

                {itineraryDay && (
                  <span className="text-[10px] font-bold text-primary-700 bg-primary-100/80 px-1.5 py-0.2 rounded">
                    D{itineraryDay.dayNumber}
                  </span>
                )}
              </div>

              {/* In-Trip Details */}
              {isInTrip && itineraryDay && (
                <div className="mt-1 space-y-1 overflow-hidden">
                  {/* City Name */}
                  {itineraryDay.city && (
                    <div className="flex items-center gap-0.5 text-[10px] font-semibold text-primary-800 truncate">
                      <MapPin className="h-2.5 w-2.5 shrink-0 text-primary-600" />
                      <span className="truncate">{itineraryDay.city.name}</span>
                    </div>
                  )}

                  {/* Activities count badge */}
                  <div className="flex items-center justify-between text-[9px] text-slate-600 font-medium">
                    <span>{itineraryDay.items.length} acts</span>
                    {dayCost > 0 && (
                      <span className="font-bold text-emerald-700 hidden sm:inline">
                        {formatAmount(dayCost, currency)}
                      </span>
                    )}
                  </div>

                  {/* Weather forecast pill (Feature 9) */}
                  {weatherByDayId?.[itineraryDay.id] && (
                    <div className="hidden sm:block">
                      <WeatherBadge weather={weatherByDayId[itineraryDay.id]} compact />
                    </div>
                  )}
                </div>
              )}

              {/* Start / End Labels */}
              {isStartDay && (
                <div className="text-[9px] font-extrabold text-blue-700 uppercase tracking-tighter text-center">
                  Start
                </div>
              )}
              {isEndDay && !isStartDay && (
                <div className="text-[9px] font-extrabold text-purple-700 uppercase tracking-tighter text-center">
                  End
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Calendar Legend */}
      <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-full bg-primary-600" />
          <span>Trip Days</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-full bg-amber-400" />
          <span>Today</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-primary-600 font-bold">D#</span>
          <span>Trip Day Number</span>
        </div>
      </div>
    </div>
  )
}
