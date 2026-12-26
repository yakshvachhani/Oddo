import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Tripweave — Luxury Travel & Bespoke Itineraries',
    template: '%s | Tripweave',
  },
  description:
    'Curate your journeys with Tripweave. Discover iconic destinations, craft day-by-day itineraries, manage travel budgets, and share bespoke travel plans.',
  keywords: ['luxury travel', 'itinerary', 'trip planning', 'travel planner', 'tripweave'],
  openGraph: {
    type: 'website',
    siteName: 'Tripweave',
    title: 'Tripweave — Luxury Travel & Bespoke Itineraries',
    description: 'Curate your journeys, discover iconic destinations, build bespoke itineraries, and share your adventures.',
  },
}

// resizes-content: on Android the page shrinks above the keyboard, so Save stays visible.
// (iPhones ignore it; Modal handles those with visualViewport.)
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  interactiveWidget: 'resizes-content',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8F6F1] text-[#252A31] antialiased">
        {children}
      </body>
    </html>
  )
}
