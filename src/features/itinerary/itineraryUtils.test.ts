import { describe, it, expect } from 'vitest'
import type { TripDay } from '@/types/trip'
import {
  buildDateRange,
  generateDaysForTrip,
  moveActivityBetweenDays,
  recalculateSlotTimestamps,
  computePackingProgress,
  instantiatePackingTemplate,
  DEFAULT_PACKING_TEMPLATES,
} from './itineraryUtils'

describe('itineraryUtils', () => {
  it('auto-generates inclusive Day 1..N tabs from trip dates', () => {
    const dates = buildDateRange('2027-06-01', '2027-06-04')
    expect(dates).toEqual(['2027-06-01', '2027-06-02', '2027-06-03', '2027-06-04'])

    const days = generateDaysForTrip('2027-06-01', '2027-06-03', [
      { id: 'd1', city: 'Tokyo', country: 'Japan', countryCode: 'JP', coordinates: { lat: 35.67, lng: 139.65 } },
    ])
    expect(days).toHaveLength(3)
    expect(days[0].dayNumber).toBe(1)
    expect(days[2].dayNumber).toBe(3)
    expect(days[0].cityLabel).toBe('Tokyo')
  })

  it('recalculates sequential start/end timestamps per slot', () => {
    const updated = recalculateSlotTimestamps(
      [
        {
          id: 'a1',
          dayId: 'd1',
          title: 'Breakfast',
          category: 'RESTAURANT',
          slot: 'MORNING',
          startTime: '00:00',
          endTime: '00:00',
          durationMinutes: 60,
          estimatedCostUsd: 15,
          sortOrder: 0,
        },
        {
          id: 'a2',
          dayId: 'd1',
          title: 'Temple',
          category: 'ATTRACTION',
          slot: 'MORNING',
          startTime: '00:00',
          endTime: '00:00',
          durationMinutes: 90,
          estimatedCostUsd: 0,
          sortOrder: 1,
        },
      ],
      'd1'
    )

    expect(updated[0].startTime).toBe('09:00')
    expect(updated[0].endTime).toBe('10:00')
    expect(updated[1].startTime).toBe('10:15')
    expect(updated[1].endTime).toBe('11:45')
  })

  it('moves activities across days and updates both day timelines', () => {
    const days: TripDay[] = [
      {
        id: 'day-1',
        dayNumber: 1,
        date: '2027-06-01',
        activities: [
          {
            id: 'act-1',
            dayId: 'day-1',
            title: 'Museum',
            category: 'ATTRACTION',
            slot: 'MORNING',
            startTime: '09:00',
            endTime: '11:00',
            durationMinutes: 120,
            estimatedCostUsd: 20,
            sortOrder: 0,
          },
        ],
      },
      {
        id: 'day-2',
        dayNumber: 2,
        date: '2027-06-02',
        activities: [],
      },
    ]

    const moved = moveActivityBetweenDays(days, {
      activityId: 'act-1',
      sourceDayId: 'day-1',
      targetDayId: 'day-2',
      targetSlot: 'EVENING',
    })

    expect(moved[0].activities).toHaveLength(0)
    expect(moved[1].activities).toHaveLength(1)
    expect(moved[1].activities[0].slot).toBe('EVENING')
    expect(moved[1].activities[0].dayId).toBe('day-2')
    expect(moved[1].activities[0].startTime).toBe('18:00')
  })

  it('computes packing progress and instantiates reusable templates cleanly', () => {
    const list = instantiatePackingTemplate(DEFAULT_PACKING_TEMPLATES[0])
    expect(list.items.length).toBeGreaterThan(0)
    expect(list.items.every((i) => !i.packed)).toBe(true)

    const mutated = list.items.map((item, idx) => (idx < 3 ? { ...item, packed: true } : item))
    const progress = computePackingProgress(mutated)
    expect(progress.packed).toBe(3)
    expect(progress.total).toBe(list.items.length)
    expect(progress.percent).toBe(Math.round((3 / list.items.length) * 100))
  })
})
