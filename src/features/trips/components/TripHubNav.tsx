'use client'

import React from 'react'
import { usePathname } from 'next/navigation'
import {
  Layers,
  Calendar,
  CalendarCheck,
  MapPin,
  Wallet,
  FileText,
  StickyNote,
  Sparkles,
  Luggage,
  BookOpen,
} from 'lucide-react'
import { ScrollTabs } from '@/components/ui/ScrollTabs'
import { TripLiveBar } from '@/components/trips/TripLive'

interface TripHubNavProps {
  tripId: string
  activeTab?: 'today' | 'itinerary' | 'ai' | 'calendar' | 'map' | 'budget' | 'bookings' | 'packing' | 'notes' | 'journal'
  /** Viewers can't use the AI planner, so its link is hidden for them */
  role?: 'OWNER' | 'EDITOR' | 'VIEWER'
}

export function TripHubNav({ tripId, activeTab, role }: TripHubNavProps) {
  const pathname = usePathname()

  const tabs = [
    { key: 'today', label: 'Today', href: `/trips/${tripId}?tab=today`, icon: CalendarCheck },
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
      <ScrollTabs label="Trip sections" tabs={visibleTabs} activeKey={activeTab ?? tabs.find((tab) => tab.href === pathname)?.key} />
    </div>
  )
}
