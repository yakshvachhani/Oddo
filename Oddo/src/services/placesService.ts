// ============================================================
// Places & Geocoding Service — Developer 1
// ============================================================
// Provides destination search, curated place catalog (with real
// coordinates), nearby discovery, and distance/cost estimation.
// Works completely offline with optional live Nominatim lookup.
// ============================================================

import type {
  Coordinates,
  Destination,
  NearbyPlace,
  PlaceCategory,
  TravelMode,
} from '@/types/trip'

type CatalogPlace = Omit<NearbyPlace, 'distanceKm'>

type CityCatalogEntry = Destination & {
  places: CatalogPlace[]
}

const CITY_CATALOG: CityCatalogEntry[] = [
  {
    id: 'dest-tokyo',
    city: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    coordinates: { lat: 35.6762, lng: 139.6503 },
    coverImageUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200',
    places: [
      { id: 'tyo-h1', name: 'Park Hyatt Tokyo', category: 'HOTEL', description: 'Iconic skyline hotel in Shinjuku with panoramic Mount Fuji views.', address: '3-7-1-2 Nishi-Shinjuku, Tokyo', coordinates: { lat: 35.6856, lng: 139.6908 }, rating: 4.8, estimatedCostUsd: 380, suggestedDurationMinutes: 60 },
      { id: 'tyo-h2', name: 'Asakusa Boutique Inn', category: 'HOTEL', description: 'Cozy modern hotel steps away from Senso-ji Temple.', address: 'Asakusa, Taito City, Tokyo', coordinates: { lat: 35.7118, lng: 139.7966 }, rating: 4.5, estimatedCostUsd: 110, suggestedDurationMinutes: 60 },
      { id: 'tyo-a1', name: 'Senso-ji Temple', category: 'ATTRACTION', description: "Tokyo's oldest Buddhist temple with bustling Nakamise shopping street.", address: '2-3-1 Asakusa, Taito, Tokyo', coordinates: { lat: 35.7148, lng: 139.7967 }, rating: 4.8, estimatedCostUsd: 0, suggestedDurationMinutes: 90 },
      { id: 'tyo-a2', name: 'Shibuya Crossing', category: 'ATTRACTION', description: "The world's busiest pedestrian intersection and neon hub.", address: 'Shibuya, Tokyo', coordinates: { lat: 35.6595, lng: 139.7004 }, rating: 4.7, estimatedCostUsd: 0, suggestedDurationMinutes: 45 },
      { id: 'tyo-a3', name: 'teamLab Planets', category: 'ATTRACTION', description: 'Immersive barefoot digital art museum with water and light rooms.', address: 'Toyosu, Koto City, Tokyo', coordinates: { lat: 35.6491, lng: 139.7898 }, rating: 4.9, estimatedCostUsd: 32, suggestedDurationMinutes: 120 },
      { id: 'tyo-n1', name: 'Meiji Jingu Forest', category: 'NATURE', description: 'Tranquil cedar forest shrine oasis right next to Harajuku.', address: '1-1 Yoyogikamizonocho, Shibuya', coordinates: { lat: 35.6764, lng: 139.6993 }, rating: 4.8, estimatedCostUsd: 0, suggestedDurationMinutes: 75 },
      { id: 'tyo-r1', name: 'Tsukiji Outer Market', category: 'RESTAURANT', description: 'Fresh sushi, tamagoyaki, and vibrant street food stalls.', address: '4-16-2 Tsukiji, Chuo City', coordinates: { lat: 35.6655, lng: 139.7707 }, rating: 4.7, estimatedCostUsd: 28, suggestedDurationMinutes: 90 },
      { id: 'tyo-r2', name: 'Ichiran Ramen Shibuya', category: 'RESTAURANT', description: 'Famous tonkotsu ramen served in cozy solo booths.', address: 'Jinnan, Shibuya City, Tokyo', coordinates: { lat: 35.6619, lng: 139.7009 }, rating: 4.6, estimatedCostUsd: 16, suggestedDurationMinutes: 50 },
      { id: 'tyo-s1', name: 'Harajuku Takeshita Street', category: 'SHOPPING', description: 'Youth fashion boutiques, vintage finds, and sweet crepes.', address: 'Jingumae, Shibuya City, Tokyo', coordinates: { lat: 35.6716, lng: 139.7031 }, rating: 4.5, estimatedCostUsd: 35, suggestedDurationMinutes: 90 },
      { id: 'tyo-t1', name: 'Tokyo Station Hub', category: 'TRANSIT', description: 'Central Shinkansen bullet train and metro gateway.', address: 'Marunouchi, Chiyoda City', coordinates: { lat: 35.6812, lng: 139.7671 }, rating: 4.6, estimatedCostUsd: 10, suggestedDurationMinutes: 30 },
    ],
  },
  {
    id: 'dest-paris',
    city: 'Paris',
    country: 'France',
    countryCode: 'FR',
    coordinates: { lat: 48.8566, lng: 2.3522 },
    coverImageUrl: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200',
    places: [
      { id: 'par-h1', name: 'Hôtel Le Marais', category: 'HOTEL', description: 'Charming boutique hotel in the heart of historic Le Marais.', address: 'Le Marais, 4th Arr., Paris', coordinates: { lat: 48.8576, lng: 2.3585 }, rating: 4.6, estimatedCostUsd: 220, suggestedDurationMinutes: 60 },
      { id: 'par-a1', name: 'Eiffel Tower', category: 'ATTRACTION', description: 'Iconic wrought-iron landmark with sweeping city panoramas.', address: 'Champ de Mars, Paris', coordinates: { lat: 48.8584, lng: 2.2945 }, rating: 4.8, estimatedCostUsd: 30, suggestedDurationMinutes: 120 },
      { id: 'par-a2', name: 'Louvre Museum', category: 'ATTRACTION', description: "World's largest art museum housing the Mona Lisa.", address: 'Rue de Rivoli, Paris', coordinates: { lat: 48.8606, lng: 2.3376 }, rating: 4.9, estimatedCostUsd: 22, suggestedDurationMinutes: 180 },
      { id: 'par-a3', name: 'Montmartre & Sacré-Cœur', category: 'ATTRACTION', description: 'Hilltop artist village crowned by a white limestone basilica.', address: 'Montmartre, 18th Arr., Paris', coordinates: { lat: 48.8867, lng: 2.3431 }, rating: 4.8, estimatedCostUsd: 0, suggestedDurationMinutes: 120 },
      { id: 'par-n1', name: 'Luxembourg Gardens', category: 'NATURE', description: 'Manicured lawns, fountains, and tree-lined promenades.', address: '6th Arrondissement, Paris', coordinates: { lat: 48.8462, lng: 2.3372 }, rating: 4.8, estimatedCostUsd: 0, suggestedDurationMinutes: 75 },
      { id: 'par-r1', name: 'Du Pain et des Idées', category: 'RESTAURANT', description: 'Historic artisanal bakery famed for pistachio-chocolate escargot.', address: '34 Rue Yves Toudic, Paris', coordinates: { lat: 48.8712, lng: 2.3627 }, rating: 4.8, estimatedCostUsd: 18, suggestedDurationMinutes: 45 },
      { id: 'par-r2', name: 'Bouillon Chartier', category: 'RESTAURANT', description: 'Classic 1896 Belle Époque brasserie serving traditional French fare.', address: '7 Rue du Faubourg Montmartre', coordinates: { lat: 48.8719, lng: 2.3431 }, rating: 4.5, estimatedCostUsd: 28, suggestedDurationMinutes: 90 },
      { id: 'par-s1', name: 'Champs-Élysées', category: 'SHOPPING', description: 'Grand boulevard lined with flagship stores and cafes.', address: '8th Arrondissement, Paris', coordinates: { lat: 48.8698, lng: 2.3075 }, rating: 4.5, estimatedCostUsd: 50, suggestedDurationMinutes: 90 },
    ],
  },
  {
    id: 'dest-nyc',
    city: 'New York City',
    country: 'United States',
    countryCode: 'US',
    coordinates: { lat: 40.7128, lng: -74.006 },
    coverImageUrl: 'https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?w=1200',
    places: [
      { id: 'nyc-h1', name: 'Midtown Loft Hotel', category: 'HOTEL', description: 'Walkable Midtown base near subway lines and Bryant Park.', address: 'Midtown Manhattan, NY', coordinates: { lat: 40.7536, lng: -73.9832 }, rating: 4.5, estimatedCostUsd: 260, suggestedDurationMinutes: 60 },
      { id: 'nyc-a1', name: 'Empire State Building', category: 'ATTRACTION', description: 'Art Deco skyscraper offering 360-degree Manhattan views.', address: '20 W 34th St, New York', coordinates: { lat: 40.7484, lng: -73.9857 }, rating: 4.7, estimatedCostUsd: 44, suggestedDurationMinutes: 90 },
      { id: 'nyc-a2', name: 'Metropolitan Museum of Art', category: 'ATTRACTION', description: 'Spanning 5,000 years of art beside Central Park.', address: '1000 5th Ave, New York', coordinates: { lat: 40.7794, lng: -73.9632 }, rating: 4.9, estimatedCostUsd: 30, suggestedDurationMinutes: 150 },
      { id: 'nyc-n1', name: 'Central Park South Loop', category: 'NATURE', description: 'Lakes, bridges, and quiet woodland trails in Midtown.', address: 'Central Park, New York', coordinates: { lat: 40.7736, lng: -73.9712 }, rating: 4.9, estimatedCostUsd: 0, suggestedDurationMinutes: 90 },
      { id: 'nyc-r1', name: 'Chelsea Market', category: 'RESTAURANT', description: 'Bustling indoor food hall with tacos, seafood, and bakeries.', address: '75 9th Ave, New York', coordinates: { lat: 40.7424, lng: -74.006 }, rating: 4.7, estimatedCostUsd: 25, suggestedDurationMinutes: 75 },
      { id: 'nyc-a3', name: 'Brooklyn Bridge Walk', category: 'ATTRACTION', description: 'Iconic 1883 suspension bridge with skyline photo spots.', address: 'Brooklyn Bridge, New York', coordinates: { lat: 40.7061, lng: -73.9969 }, rating: 4.8, estimatedCostUsd: 0, suggestedDurationMinutes: 60 },
      { id: 'nyc-r2', name: "Joe's Pizza Greenwich", category: 'RESTAURANT', description: 'Classic crisp New York slice institution since 1975.', address: '7 Carmine St, New York', coordinates: { lat: 40.7306, lng: -74.0021 }, rating: 4.7, estimatedCostUsd: 12, suggestedDurationMinutes: 35 },
    ],
  },
  {
    id: 'dest-bali',
    city: 'Bali',
    country: 'Indonesia',
    countryCode: 'ID',
    coordinates: { lat: -8.5069, lng: 115.2625 },
    coverImageUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200',
    places: [
      { id: 'bal-h1', name: 'Ubud Jungle Resort', category: 'HOTEL', description: 'Infinity pool villas overlooking lush emerald rice valleys.', address: 'Ubud, Gianyar, Bali', coordinates: { lat: -8.486, lng: 115.259 }, rating: 4.9, estimatedCostUsd: 145, suggestedDurationMinutes: 60 },
      { id: 'bal-n1', name: 'Tegallalang Rice Terraces', category: 'NATURE', description: 'UNESCO-recognized stepped emerald rice paddies at sunrise.', address: 'Tegallalang, Ubud, Bali', coordinates: { lat: -8.4312, lng: 115.2793 }, rating: 4.7, estimatedCostUsd: 5, suggestedDurationMinutes: 90 },
      { id: 'bal-a1', name: 'Ubud Monkey Forest', category: 'ATTRACTION', description: 'Sacred jungle temple sanctuary home to long-tailed macaques.', address: 'Jl. Monkey Forest, Ubud', coordinates: { lat: -8.5194, lng: 115.2606 }, rating: 4.5, estimatedCostUsd: 6, suggestedDurationMinutes: 90 },
      { id: 'bal-a2', name: 'Uluwatu Cliff Temple', category: 'ATTRACTION', description: 'Dramatic oceanfront temple famous for sunset Kecak dance.', address: 'Pecatu, South Kuta, Bali', coordinates: { lat: -8.8291, lng: 115.0849 }, rating: 4.8, estimatedCostUsd: 10, suggestedDurationMinutes: 120 },
      { id: 'bal-r1', name: 'Locavore To Go', category: 'RESTAURANT', description: 'Farm-to-table Balinese inspired bistro with local ingredients.', address: 'Jl. Dewisita, Ubud, Bali', coordinates: { lat: -8.5085, lng: 115.2647 }, rating: 4.7, estimatedCostUsd: 18, suggestedDurationMinutes: 75 },
      { id: 'bal-s1', name: 'Ubud Art Market', category: 'SHOPPING', description: 'Woven bags, batik textiles, and handcrafted wood carvings.', address: 'Jl. Raya Ubud No.35', coordinates: { lat: -8.5065, lng: 115.2627 }, rating: 4.5, estimatedCostUsd: 25, suggestedDurationMinutes: 60 },
    ],
  },
  {
    id: 'dest-barcelona',
    city: 'Barcelona',
    country: 'Spain',
    countryCode: 'ES',
    coordinates: { lat: 41.3851, lng: 2.1734 },
    coverImageUrl: 'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?w=1200',
    places: [
      { id: 'bcn-h1', name: 'Eixample Courtyard Hotel', category: 'HOTEL', description: 'Sunny modernist stay close to Passeig de Gràcia.', address: 'Eixample, Barcelona', coordinates: { lat: 41.3917, lng: 2.1649 }, rating: 4.6, estimatedCostUsd: 175, suggestedDurationMinutes: 60 },
      { id: 'bcn-a1', name: 'Sagrada Família', category: 'ATTRACTION', description: "Gaudí's awe-inspiring basilica bathed in stained-glass light.", address: 'C/ de Mallorca, 401, Barcelona', coordinates: { lat: 41.4036, lng: 2.1744 }, rating: 4.9, estimatedCostUsd: 28, suggestedDurationMinutes: 120 },
      { id: 'bcn-a2', name: 'Park Güell', category: 'NATURE', description: 'Mosaic hillside park overlooking the Mediterranean coast.', address: 'Gràcia, Barcelona', coordinates: { lat: 41.4145, lng: 2.1527 }, rating: 4.7, estimatedCostUsd: 12, suggestedDurationMinutes: 90 },
      { id: 'bcn-r1', name: 'La Boqueria Market', category: 'RESTAURANT', description: 'Colorful La Rambla food market packed with tapas counters.', address: 'La Rambla, 91, Barcelona', coordinates: { lat: 41.3817, lng: 2.1716 }, rating: 4.6, estimatedCostUsd: 22, suggestedDurationMinutes: 75 },
      { id: 'bcn-a3', name: 'Gothic Quarter', category: 'ATTRACTION', description: 'Medieval alleys, Roman walls, and hidden plaza cafes.', address: 'Barri Gòtic, Barcelona', coordinates: { lat: 41.3833, lng: 2.1761 }, rating: 4.8, estimatedCostUsd: 0, suggestedDurationMinutes: 90 },
      { id: 'bcn-n1', name: 'Barceloneta Beach', category: 'NATURE', description: 'Golden urban beach ideal for late-afternoon relaxation.', address: 'Barceloneta, Barcelona', coordinates: { lat: 41.3784, lng: 2.1925 }, rating: 4.5, estimatedCostUsd: 0, suggestedDurationMinutes: 120 },
    ],
  },
  {
    id: 'dest-kyoto',
    city: 'Kyoto',
    country: 'Japan',
    countryCode: 'JP',
    coordinates: { lat: 35.0116, lng: 135.7681 },
    coverImageUrl: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200',
    places: [
      { id: 'kyo-h1', name: 'Gion Machiya Ryokan', category: 'HOTEL', description: 'Traditional tatami guesthouse in historic geisha district.', address: 'Gion, Higashiyama, Kyoto', coordinates: { lat: 35.0037, lng: 135.7756 }, rating: 4.8, estimatedCostUsd: 210, suggestedDurationMinutes: 60 },
      { id: 'kyo-a1', name: 'Fushimi Inari Taisha', category: 'ATTRACTION', description: 'Thousands of vermilion torii gates winding up Mt. Inari.', address: 'Fushimi Ward, Kyoto', coordinates: { lat: 34.9671, lng: 135.7727 }, rating: 4.9, estimatedCostUsd: 0, suggestedDurationMinutes: 120 },
      { id: 'kyo-n1', name: 'Arashiyama Bamboo Grove', category: 'NATURE', description: 'Soaring emerald bamboo path alongside Katsura River.', address: 'Ukyo Ward, Kyoto', coordinates: { lat: 35.017, lng: 135.6713 }, rating: 4.8, estimatedCostUsd: 0, suggestedDurationMinutes: 90 },
      { id: 'kyo-a2', name: 'Kiyomizu-dera Temple', category: 'ATTRACTION', description: 'Hilltop wooden stage temple overlooking cherry & maple trees.', address: 'Higashiyama Ward, Kyoto', coordinates: { lat: 34.9949, lng: 135.785 }, rating: 4.8, estimatedCostUsd: 4, suggestedDurationMinutes: 90 },
      { id: 'kyo-r1', name: 'Nishiki Market', category: 'RESTAURANT', description: "Covered 'Kyoto's Kitchen' alley with matcha, pickles, and skewers.", address: 'Nakagyo Ward, Kyoto', coordinates: { lat: 35.005, lng: 135.7649 }, rating: 4.6, estimatedCostUsd: 20, suggestedDurationMinutes: 75 },
    ],
  },
]

const ALL_CATALOG_PLACES: CatalogPlace[] = CITY_CATALOG.flatMap((c) => c.places)

/**
 * Great-circle Haversine distance in kilometers.
 */
export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
  return Math.round(R * c * 100) / 100
}

export function kmToMiles(km: number): number {
  return Math.round(km * 0.621371 * 100) / 100
}

/**
 * Estimates duration (minutes), fuel cost, and transit cost for a route leg.
 */
export function estimateSegmentMetrics(
  from: Coordinates,
  to: Coordinates,
  mode: TravelMode = 'DRIVE'
): {
  distanceKm: number
  distanceMiles: number
  durationMinutes: number
  estimatedFuelCostUsd: number
  estimatedTransitCostUsd: number
} {
  const distanceKm = haversineDistanceKm(from, to)
  const distanceMiles = kmToMiles(distanceKm)

  // Mode speed estimates (city/metro mixed average)
  const avgSpeedKmh = mode === 'WALK' ? 4.8 : mode === 'TRANSIT' ? 24 : 32
  const baseWaitMinutes = mode === 'TRANSIT' ? 6 : 0
  const durationMinutes =
    distanceKm === 0
      ? 0
      : Math.max(3, Math.round((distanceKm / avgSpeedKmh) * 60 + baseWaitMinutes))

  // Rough fuel cost: ~$0.16/km (compact car)
  const estimatedFuelCostUsd =
    mode === 'WALK' ? 0 : Math.round(distanceKm * 0.16 * 100) / 100
  // Rough transit cost: flat base fare + small distance component
  const estimatedTransitCostUsd =
    mode === 'WALK' || distanceKm === 0
      ? 0
      : Math.round((1.5 + distanceKm * 0.22) * 100) / 100

  return {
    distanceKm,
    distanceMiles,
    durationMinutes,
    estimatedFuelCostUsd,
    estimatedTransitCostUsd,
  }
}

/**
 * Returns default seeded destinations for quick pickers and demos.
 */
export function getFeaturedDestinations(): Destination[] {
  return CITY_CATALOG.map(({ places: _places, ...dest }) => dest)
}

/**
 * Searches curated destinations first, falling back to Nominatim if requested.
 */
export async function searchDestinations(
  query: string,
  options: { allowRemote?: boolean } = {}
): Promise<Destination[]> {
  const normalized = query.trim().toLowerCase()
  const localMatches = getFeaturedDestinations().filter(
    (d) =>
      !normalized ||
      d.city.toLowerCase().includes(normalized) ||
      d.country.toLowerCase().includes(normalized)
  )

  if (localMatches.length > 0 || !options.allowRemote || normalized.length < 3) {
    return localMatches
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 4000)
    const url = new URL('https://nominatim.openstreetmap.org/search')
    url.searchParams.set('q', query)
    url.searchParams.set('format', 'json')
    url.searchParams.set('limit', '5')
    url.searchParams.set('addressdetails', '1')

    const res = await fetch(url.toString(), { signal: controller.signal })
    clearTimeout(timer)
    if (!res.ok) return []

    const data: Array<{
      place_id: number
      display_name: string
      lat: string
      lon: string
      address?: { city?: string; town?: string; country?: string; country_code?: string }
    }> = await res.json()

    return data.map((item) => ({
      id: `osm-${item.place_id}`,
      city: item.address?.city || item.address?.town || item.display_name.split(',')[0],
      country: item.address?.country || 'Unknown',
      countryCode: (item.address?.country_code || 'XX').toUpperCase(),
      coordinates: { lat: parseFloat(item.lat), lng: parseFloat(item.lon) },
    }))
  } catch {
    return []
  }
}

/**
 * Returns catalog places for a destination city label (fuzzy matched).
 */
export function getPlacesForDestination(cityName: string): CatalogPlace[] {
  const normalized = cityName.trim().toLowerCase()
  const match = CITY_CATALOG.find(
    (c) =>
      c.city.toLowerCase() === normalized ||
      c.city.toLowerCase().includes(normalized) ||
      normalized.includes(c.city.toLowerCase())
  )
  return match?.places ?? []
}

/**
 * Finds nearby hotels, restaurants, and attractions around a coordinate pin.
 */
export function searchNearbyPlaces(params: {
  center: Coordinates
  radiusKm?: number
  category?: PlaceCategory | 'ALL'
  query?: string
  limit?: number
}): NearbyPlace[] {
  const { center, radiusKm = 25, category = 'ALL', query = '', limit = 12 } = params
  const q = query.trim().toLowerCase()

  const withDistance: NearbyPlace[] = ALL_CATALOG_PLACES.map((p) => ({
    ...p,
    distanceKm: haversineDistanceKm(center, p.coordinates),
  }))

  const filtered = withDistance.filter((p) => {
    if (p.distanceKm > radiusKm) return false
    if (category !== 'ALL' && p.category !== category) return false
    if (
      q &&
      !p.name.toLowerCase().includes(q) &&
      !p.description.toLowerCase().includes(q) &&
      !p.address.toLowerCase().includes(q)
    ) {
      return false
    }
    return true
  })

  filtered.sort((a, b) => a.distanceKm - b.distanceKm || b.rating - a.rating)
  return filtered.slice(0, limit)
}
