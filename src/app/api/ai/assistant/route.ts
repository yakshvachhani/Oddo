// ============================================================
// POST /api/ai/assistant — Structured AI itinerary generator
// ------------------------------------------------------------
// Body: AIPlannerRequest (+ optional free-form `notes`).
// Returns { plan: AIPlannerResponse, notice: string | null }.
// Uses Gemini JSON mode when GEMINI_API_KEY is set; the reply is
// validated with Zod before use. Without a key, or if the model
// output is unusable, falls back to the deterministic smart engine.
// ============================================================

import { NextRequest } from 'next/server'
import { requireAuth, withErrorHandler, apiSuccess } from '@/lib/auth/helpers'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { enforceRateLimit, AI_ASSISTANT_LIMIT } from '@/lib/rateLimit'
import { parseBody, assertPayloadBounds } from '@/lib/validation/parseBody'
import { aiPlannerRequestSchema, aiPlanSchema } from '@/lib/validation/tripModules.schema'
import { buildSmartItinerary } from '@/services/aiPlannerService'
import type { AIPlannerRequest, AIPlannerResponse } from '@/types/trip'

const GEMINI_MODEL = 'gemini-2.0-flash'
const TIMEOUT_MS = 25_000

function buildPrompt(req: AIPlannerRequest & { notes?: string }): string {
  return [
    'You are a travel concierge. Plan a realistic day-by-day itinerary.',
    `Destinations (in order): ${req.destinations.join(', ')}`,
    `Days: ${req.durationDays} | Budget tier: ${req.budgetTier} | Style: ${req.travelStyle} | Group: ${req.groupType}`,
    req.notes ? `Traveler wishes: ${req.notes}` : '',
    '',
    'Respond with ONLY a JSON object of this exact shape:',
    '{ "title": string, "summary": string, "days": [ { "dayNumber": number (1-based),',
    '  "cityLabel": string, "theme": string, "activities": [ { "slot": "MORNING"|"AFTERNOON"|"EVENING",',
    '  "title": string, "description": string (<= 300 chars),',
    '  "category": "HOTEL"|"RESTAURANT"|"ATTRACTION"|"TRANSIT"|"SHOPPING"|"NATURE"|"OTHER",',
    '  "startTime": "HH:MM", "endTime": "HH:MM", "durationMinutes": number,',
    '  "estimatedCostUsd": number (per person), "latitude": number, "longitude": number,',
    '  "address": string } ] } ] }',
    `Include exactly ${req.durationDays} days and 3 activities per day (one per slot).`,
    'Use real, existing places with accurate coordinates. Do not invent live prices or availability;',
    'costs are rough per-person estimates.',
  ]
    .filter(Boolean)
    .join('\n')
}

async function generateWithGemini(
  req: AIPlannerRequest & { notes?: string },
  apiKey: string
): Promise<AIPlannerResponse> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: buildPrompt(req) }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
      }),
    }
  )
  if (!res.ok) throw new Error(`AI provider returned HTTP ${res.status}`)

  const body = await res.json()
  const text: unknown = body?.candidates?.[0]?.content?.parts?.[0]?.text
  if (typeof text !== 'string' || text.length > 512 * 1024) {
    throw new Error('AI provider returned no usable content')
  }

  const rawPlan: unknown = JSON.parse(text)
  assertPayloadBounds(rawPlan)
  const parsed = aiPlanSchema.safeParse(rawPlan)
  if (!parsed.success) throw new Error('AI response did not match the itinerary schema')

  // Normalise: keep only days inside the requested range, add ids and totals
  const days = parsed.data.days
    .filter((d) => d.dayNumber >= 1 && d.dayNumber <= req.durationDays)
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .map((day) => ({
      dayNumber: day.dayNumber,
      cityLabel: day.cityLabel,
      theme: day.theme,
      activities: day.activities.map((act, i) => ({
        id: `ai-${day.dayNumber}-${i}`,
        slot: act.slot,
        title: act.title,
        description: act.description,
        category: act.category,
        startTime: act.startTime,
        endTime: act.endTime,
        durationMinutes: act.durationMinutes,
        estimatedCostUsd: Math.round(act.estimatedCostUsd),
        address: act.address,
        coordinates:
          act.latitude !== undefined && act.longitude !== undefined
            ? { lat: act.latitude, lng: act.longitude }
            : undefined,
      })),
    }))
  if (days.length === 0) throw new Error('AI response contained no usable days')

  return {
    title: parsed.data.title,
    summary: parsed.data.summary,
    source: 'LIVE_AI',
    budgetTier: req.budgetTier,
    travelStyle: req.travelStyle,
    groupType: req.groupType,
    totalEstimatedCostUsd: days.reduce(
      (sum, d) => sum + d.activities.reduce((s, a) => s + a.estimatedCostUsd, 0),
      0
    ),
    days,
  }
}

export const POST = withErrorHandler(async (request: NextRequest) => {
  const { userId } = await requireAuth(request)
  const req = await parseBody(request, aiPlannerRequestSchema)
  // Planning for a specific trip changes how it's used, so require edit rights on it
  if (req.tripId) await requireTripAccess(request, req.tripId, 'edit')
  await enforceRateLimit(userId, AI_ASSISTANT_LIMIT)

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return apiSuccess({
      plan: buildSmartItinerary(req),
      notice: 'Live AI is not configured (set GEMINI_API_KEY). Showing a smart-engine plan instead.',
    })
  }

  try {
    return apiSuccess({ plan: await generateWithGemini(req, apiKey), notice: null })
  } catch (err) {
    console.error('[AI Assistant] falling back to smart engine:', err)
    return apiSuccess({
      plan: buildSmartItinerary(req),
      notice: 'The AI provider was unavailable, so this plan comes from the smart engine.',
    })
  }
})
