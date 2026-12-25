'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Layers,
  Calendar,
  MapPin,
  Wallet,
  FileText,
  StickyNote,
  Sparkles,
  Luggage,
  BookOpen,
} from 'lucide-react'
import { TripLiveBar } from '@/components/trips/TripLive'

interface TripHubNavProps {
  tripId: string
  activeTab?: 'itinerary' | 'ai' | 'calendar' | 'map' | 'budget' | 'bookings' | 'packing' | 'notes' | 'journal'
  /** Viewers can't use the AI planner, so its link is hidden for them */
  role?: 'OWNER' | 'EDITOR' | 'VIEWER'
}

export function TripHubNav({ tripId, activeTab, role }: TripHubNavProps) {
  const pathname = usePathname()

  const tabs = [
    { key: 'itinerary', label: 'Itinerary', href: `/trips/${tripId}/itinerary`, icon: Layers },
    { key: 'ai', label: 'AI Planner', href: `/trips/${tripId}?tab=ai`, icon: Sparkles },
    { key: 'calendar', label: 'Calendar', href: `/trips/${tripId}/calendar`, icon: Calendar },
    { key: 'map', label: 'Map', href: `/trips/${tripId}?tab=map`, icon: MapPin },
    { key: 'budget', label: 'Budget & Splits', href: `/trips/${tripId}/budget`, icon: Wallet },
    { key: 'bookings', label: 'Bookings & Docs', href: `/trips/${tripId}?tab=bookings`, icon: FileText },
    { key: 'packing', label: 'Packing', href: `/trips/${tripId}?tab=packing`, icon: Luggage },
    { key: 'notes', label: 'Notes', href: `/trips/${tripId}?tab=notes`, icon: StickyNote },
    { key: 'journal', label: 'Group & Journal', href: `/trips/${tripId}?tab=journal`, icon: BookOpen },
  ] as const
  const visibleTabs = tabs.filter((tab) => !(tab.key === 'ai' && role === 'VIEWER'))

  return (
    <div className="space-y-2">
    <TripLiveBar />
    <nav
      aria-label="Trip sections"
      className="border-b border-[#EAE5DA] bg-white rounded-xl px-2 sm:px-4 shadow-luxury overflow-x-auto"
    >
      <div className="flex items-center gap-1 min-w-max">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon
          const isActive =
            activeTab === tab.key ||
            (!activeTab && pathname === tab.href)

          return (
            <Link
              key={tab.key}
              href={tab.href}
              className={`
                relative flex items-center gap-2 px-3.5 py-3.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap
                ${isActive
                  ? 'text-[#14243A] font-semibold'
                  : 'text-[#77808C] hover:text-[#14243A]'
                }
              `}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-[#C6A66B]' : 'text-[#77808C]'}`} />
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#C6A66B] rounded-full" />
              )}
            </Link>
          )
        })}
      </div>
    </nav>
    </div>
  )
}
