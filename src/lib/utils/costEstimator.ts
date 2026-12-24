export type TravelStyle = 'BUDGET' | 'MID_RANGE' | 'LUXURY'

export interface DailyCostEstimate {
  city: string
  style: TravelStyle
  currency: string
  dailyTotal: number
  breakdown: {
    accommodation: number
    food: number
    transport: number
    activities: number
  }
}

const CITY_BASELINES_USD: Record<string, Record<TravelStyle, number>> = {
  paris: { BUDGET: 95, MID_RANGE: 240, LUXURY: 680 },
  tokyo: { BUDGET: 85, MID_RANGE: 210, LUXURY: 600 },
  london: { BUDGET: 110, MID_RANGE: 260, LUXURY: 720 },
  rome: { BUDGET: 80, MID_RANGE: 195, LUXURY: 540 },
  bali: { BUDGET: 45, MID_RANGE: 120, LUXURY: 380 },
  'new york': { BUDGET: 130, MID_RANGE: 310, LUXURY: 850 },
  dubai: { BUDGET: 100, MID_RANGE: 270, LUXURY: 790 },
}

const DEFAULT_BASELINE_USD: Record<TravelStyle, number> = {
  BUDGET: 75,
  MID_RANGE: 190,
  LUXURY: 520,
}

export function estimateDailyTripCost(city: string, style: TravelStyle): DailyCostEstimate {
  const key = city.trim().toLowerCase()
  const matched = Object.keys(CITY_BASELINES_USD).find((k) => key.includes(k))
  const dailyTotal = matched ? CITY_BASELINES_USD[matched][style] : DEFAULT_BASELINE_USD[style]

  return {
    city,
    style,
    currency: 'USD',
    dailyTotal,
    breakdown: {
      accommodation: Math.round(dailyTotal * 0.45),
      food: Math.round(dailyTotal * 0.25),
      transport: Math.round(dailyTotal * 0.12),
      activities: Math.round(dailyTotal * 0.18),
    },
  }
}
