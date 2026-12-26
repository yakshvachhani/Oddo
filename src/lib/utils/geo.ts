/** "35.68°N, 139.65°E"; null when the place has no coordinates. */
export function formatCoordinates(latitude: string | null, longitude: string | null): string | null {
  const lat = parseFloat(latitude ?? '')
  const lng = parseFloat(longitude ?? '')
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return `${Math.abs(lat).toFixed(2)}°${lat < 0 ? 'S' : 'N'}, ${Math.abs(lng).toFixed(2)}°${lng < 0 ? 'W' : 'E'}`
}
