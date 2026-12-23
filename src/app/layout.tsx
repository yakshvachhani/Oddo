import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'GlobeTrotter — Personalized Travel Planning',
    template: '%s | GlobeTrotter',
  },
  description:
    'Plan your perfect trip with GlobeTrotter. Discover cities, build day-by-day itineraries, track your budget, and share your travel plans.',
  keywords: ['travel', 'itinerary', 'trip planning', 'travel planner', 'globetrotter'],
  openGraph: {
    type: 'website',
    siteName: 'GlobeTrotter',
    title: 'GlobeTrotter — Personalized Travel Planning',
    description: 'Plan your perfect trip, discover cities, build itineraries, and share your adventures.',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  )
}
