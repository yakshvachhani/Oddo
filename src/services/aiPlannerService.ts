// ============================================================
// AI Travel Assistant Service — Developer 1
// ============================================================
// Calls an optional OpenAI-compatible proxy endpoint if configured
// via NEXT_PUBLIC_AI_PLANNER_URL; otherwise runs a rich,
// deterministic structured itinerary generator so the feature
// always works cleanly without requiring API keys.
// ============================================================

import type {
  AIPlannerDay,
  AIPlannerRequest,
  AIPlannerResponse,
  AISuggestedActivity,
  BudgetTier,
  GroupType,
  PlaceCategory,
  TimeSlot,
  TravelStyle,
} from '@/types/trip'
import { getPlacesForDestination } from './placesService'

const BUDGET_MULTIPLIERS: Record<BudgetTier, number> = {
  BUDGET: 0.65,
  MODERATE: 1.0,
  LUXURY: 1.85,
}

const GROUP_COST_LABELS: Record<GroupType, string> = {
  SOLO: 'solo explorer',
  COUPLE: 'romantic getaway',
  FAMILY: 'family-friendly',
  FRIENDS: 'group adventure',
}

const STYLE_CATEGORY_PRIORITY: Record<TravelStyle, PlaceCategory[]> = {
  RELAXED: ['NATURE', 'RESTAURANT', 'ATTRACTION', 'HOTEL'],
  CULTURAL: ['ATTRACTION', 'RESTAURANT', 'SHOPPING', 'NATURE'],
  ADVENTURE: ['NATURE', 'ATTRACTION', 'RESTAURANT', 'TRANSIT'],
  FOODIE: ['RESTAURANT', 'SHOPPING', 'ATTRACTION', 'NATURE'],
}

const SLOT_DEFAULTS: Record<TimeSlot, { start: string; end: string; duration: number }> = {
  MORNING: { start: '09:00', end: '11:00', duration: 120 },
  AFTERNOON: { start: '13:30', end: '15:30', duration: 120 },
  EVENING: { start: '18:30', end: '20:30', duration: 120 },
}

const DAY_THEMES: Record<TravelStyle, string[]> = {
  RELAXED: ['Slow Scenic Highlights', 'Hidden Corners & Cafes', 'Waterfront & Sunset Stroll', 'Leisurely Culture Day'],
  CULTURAL: ['Heritage & Iconic Landmarks', 'Museums & Artisan Quarters', 'Sacred Spaces & Traditions', 'Historic Neighborhood Walk'],
  ADVENTURE: ['Active Outdoor Exploration', 'Panoramic Heights & Trails', 'Full-Day Discovery Circuit', 'Off-the-Beaten-Path Thrills'],
  FOODIE: ['Markets & Street Food Classics', 'Signature Dining & Neighborhood Bites', 'Cafe Hopping & Local Specialties', 'Tasting Walk & Night Markets'],
}

function uid(prefix: string, seed: number): string {
  return `${prefix}-${Date.now().toString(36)}-${seed}-${Math.random().toString(36).slice(2, 6)}`
}

function adjustCost(baseUsd: number, tier: BudgetTier): number {
  if (baseUsd <= 0) return tier === 'LUXURY' ? 15 : 0
  return Math.max(0, Math.round(baseUsd * BUDGET_MULTIPLIERS[tier]))
}

function buildGenericSlotActivity(
  city: string,
  slot: TimeSlot,
  dayNumber: number,
  request: AIPlannerRequest,
  seed: number
): AISuggestedActivity {
  const timing = SLOT_DEFAULTS[slot]
  const baseCost = slot === 'MORNING' ? 20 : slot === 'AFTERNOON' ? 30 : 42

  const slotTemplates: Record<TimeSlot, { title: string; category: PlaceCategory; desc: string }> = {
    MORNING: {
      title: `${city} Old Town Morning Walk`,
      category: request.travelStyle === 'FOODIE' ? 'RESTAURANT' : 'ATTRACTION',
      desc: `Start Day ${dayNumber} exploring ${city}'s historic streets, coffee spots, and top landmarks tailored for a ${GROUP_COST_LABELS[request.groupType]} trip.`,
    },
    AFTERNOON: {
      title:
        request.travelStyle === 'ADVENTURE'
          ? `${city} Scenic Lookout & Park Trail`
          : request.travelStyle === 'FOODIE'
          ? `${city} Local Market Food Tasting`
          : `${city} Signature Museum & District`,
      category: request.travelStyle === 'ADVENTURE' ? 'NATURE' : request.travelStyle === 'FOODIE' ? 'RESTAURANT' : 'ATTRACTION',
      desc: `Curated ${request.travelStyle.toLowerCase()} afternoon stop balancing travel time and budget (${request.budgetTier.toLowerCase()} tier).`,
    },
    EVENING: {
      title: `${city} Sunset View & Dinner`,
      category: 'RESTAURANT',
      desc: `Unwind with local specialties and evening views ideal for ${GROUP_COST_LABELS[request.groupType]} travelers.`,
    },
  }

  const tpl = slotTemplates[slot]
  return {
    id: uid('ai-act', seed),
    slot,
    title: tpl.title,
    description: tpl.desc,
    category: tpl.category,
    startTime: timing.start,
    endTime: timing.end,
    durationMinutes: timing.duration,
    estimatedCostUsd: adjustCost(baseCost, request.budgetTier),
    address: `Central ${city}`,
  }
}

function buildSmartItinerary(request: AIPlannerRequest): AIPlannerResponse {
  const cleanDests = request.destinations
    .map((d) => d.trim())
    .filter(Boolean)
  const destinations = cleanDests.length > 0 ? cleanDests : ['Tokyo']
  const durationDays = Math.max(1, Math.min(14, Math.round(request.durationDays)))
  const priorityOrder = STYLE_CATEGORY_PRIORITY[request.travelStyle]
  const themes = DAY_THEMES[request.travelStyle]

  const usedPlaceIds = new Set<string>()
  const days: AIPlannerDay[] = []
  let totalEstimatedCostUsd = 0
  let seed = 1

  for (let d = 1; d <= durationDays; d++) {
    const destIndex = Math.min(
      destinations.length - 1,
      Math.floor(((d - 1) / durationDays) * destinations.length)
    )
    const cityLabel = destinations[destIndex]
    const cityPlaces = getPlacesForDestination(cityLabel).filter(
      (p) => p.category !== 'HOTEL' && !usedPlaceIds.has(p.id)
    )

    // Rank city places according to selected travel style
    cityPlaces.sort((a, b) => {
      const aRank = priorityOrder.indexOf(a.category)
      const bRank = priorityOrder.indexOf(b.category)
      const normA = aRank === -1 ? 99 : aRank
      const normB = bRank === -1 ? 99 : bRank
      if (normA !== normB) return normA - normB
      return b.rating - a.rating
    })

    const slots: TimeSlot[] = ['MORNING', 'AFTERNOON', 'EVENING']
    const activities: AISuggestedActivity[] = slots.map((slot) => {
      // Pick a restaurant for evening when available for Foodie or balanced flow
      let chosenIdx = -1
      if (slot === 'EVENING') {
        chosenIdx = cityPlaces.findIndex(
          (p) => p.category === 'RESTAURANT' && !usedPlaceIds.has(p.id)
        )
      }
      if (chosenIdx === -1) {
        chosenIdx = cityPlaces.findIndex((p) => !usedPlaceIds.has(p.id))
      }

      if (chosenIdx !== -1) {
        const place = cityPlaces[chosenIdx]
        usedPlaceIds.add(place.id)
        const timing = SLOT_DEFAULTS[slot]
        const cost = adjustCost(place.estimatedCostUsd, request.budgetTier)
        totalEstimatedCostUsd += cost
        return {
          id: uid('ai-act', seed++),
          slot,
          title: place.name,
          description: `${place.description} (${request.travelStyle.toLowerCase()} pick · ${request.groupType.toLowerCase()})`,
          category: place.category,
          startTime: timing.start,
          endTime: timing.end,
          durationMinutes: place.suggestedDurationMinutes || timing.duration,
          estimatedCostUsd: cost,
          coordinates: place.coordinates,
          address: place.address,
        }
      }

      const fallback = buildGenericSlotActivity(cityLabel, slot, d, request, seed++)
      totalEstimatedCostUsd += fallback.estimatedCostUsd
      return fallback
    })

    days.push({
      dayNumber: d,
      cityLabel,
      theme: themes[(d - 1) % themes.length],
      activities,
    })
  }

  return {
    title: `${destinations.join(' & ')} — ${durationDays}-Day ${request.travelStyle[0]}${request.travelStyle.slice(1).toLowerCase()} Plan`,
    summary: `Tailored ${request.budgetTier.toLowerCase()}-tier ${GROUP_COST_LABELS[request.groupType]} itinerary across ${destinations.join(', ')} with balanced Morning, Afternoon, and Evening pacing.`,
    source: 'SMART_ENGINE',
    budgetTier: request.budgetTier,
    travelStyle: request.travelStyle,
    groupType: request.groupType,
    totalEstimatedCostUsd,
    days,
  }
}

/**
 * Generates a structured day-wise itinerary.
 * Uses optional remote AI endpoint if configured, otherwise falls back cleanly.
 */
export async function generateAIItinerary(
  request: AIPlannerRequest
): Promise<AIPlannerResponse> {
  if (!request.destinations.length || request.destinations.every((d) => !d.trim())) {
    throw new Error('Please enter at least one destination.')
  }
  if (!Number.isFinite(request.durationDays) || request.durationDays < 1 || request.durationDays > 14) {
    throw new Error('Trip duration must be between 1 and 14 days.')
  }

  const remoteUrl = process.env.NEXT_PUBLIC_AI_PLANNER_URL
  if (remoteUrl) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 12_000)
      const res = await fetch(remoteUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: controller.signal,
      })
      clearTimeout(timer)
      if (res.ok) {
        const json = await res.json()
        if (json?.days && Array.isArray(json.days)) {
          return { ...json, source: 'LIVE_AI' } as AIPlannerResponse
        }
      }
    } catch {
      // Fall through cleanly to local smart planner engine
    }
  }

  // Slight delay gives smooth skeleton feedback in the UI
  await new Promise((resolve) => setTimeout(resolve, 350))
  return buildSmartItinerary(request)
}
