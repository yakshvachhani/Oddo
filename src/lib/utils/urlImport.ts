export interface ExtractedPlaceCandidate {
  title: string
  sourceType: 'tiktok' | 'instagram' | 'youtube' | 'blog' | 'text'
  sourceUrl?: string
}

export function detectSourceType(input: string): ExtractedPlaceCandidate['sourceType'] {
  const lower = input.toLowerCase()
  if (lower.includes('tiktok.com')) return 'tiktok'
  if (lower.includes('instagram.com')) return 'instagram'
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube'
  if (lower.startsWith('http://') || lower.startsWith('https://')) return 'blog'
  return 'text'
}

/**
 * Extracts candidate place names from pasted social URLs, captions, or travel notes.
 */
export function extractPlaceCandidates(input: string): ExtractedPlaceCandidate[] {
  const trimmed = input.trim()
  if (!trimmed) return []

  const sourceType = detectSourceType(trimmed)
  const isUrl = trimmed.startsWith('http://') || trimmed.startsWith('https://')

  if (isUrl) {
    try {
      const url = new URL(trimmed)
      const slug = url.pathname
        .split('/')
        .filter(Boolean)
        .pop()
        ?.replace(/[-_]+/g, ' ')
        .replace(/\d+/g, '')
        .trim()

      return [
        {
          title: slug && slug.length > 2 ? slug : `Imported from ${url.hostname}`,
          sourceType,
          sourceUrl: trimmed,
        },
      ]
    } catch {
      return [{ title: 'Imported Place', sourceType }]
    }
  }

  return trimmed
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2)
    .slice(0, 10)
    .map((title) => ({ title, sourceType }))
}
