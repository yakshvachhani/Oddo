'use client'

import * as React from 'react'
import {
  Compass,
  MapPin,
  Sparkles,
  Search,
  Globe,
  Layers,
  Plane,
  Building,
} from 'lucide-react'
import { CitySearch } from '@/features/destinations/components/CitySearch'
import { ActivitySearch } from '@/features/destinations/components/ActivitySearch'
import { PlacePhotoUpload } from '@/features/places/components/PlacePhotoUpload'
import { CommunityReviews } from '@/features/places/components/CommunityReviews'

export default function DiscoverPage() {
  const [activeTab, setActiveTab] = React.useState<'cities' | 'activities'>('cities')

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Banner Section */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-primary-900 via-slate-900 to-indigo-950 text-white p-8 sm:p-12 border border-slate-800 shadow-lg">
        {/* Subtle decorative circles */}
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 rounded-full bg-[#C6A66B]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/10 text-primary-300 backdrop-blur-md border border-white/10">
            <Compass className="h-3.5 w-3.5 animate-spin-slow" />
            <span>Curated Travel Discovery</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-tight">
            Discover Your Next <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-300 via-blue-200 to-indigo-200">Adventure</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            Explore world-renowned cities, authentic culinary experiences, hidden gems, and iconic landmarks.
            Find inspiration and effortlessly add destinations directly into your trips.
          </p>
        </div>

        {/* Tab Switcher Pills */}
        <div className="relative mt-8 flex flex-wrap items-center gap-3">
          <button
            onClick={() => setActiveTab('cities')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${
              activeTab === 'cities'
                ? 'bg-[#14243A] text-white shadow-md shadow-primary-900/30 ring-2 ring-primary-400'
                : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
            }`}
          >
            <Globe className="h-4 w-4" />
            <span>Explore Cities</span>
          </button>

          <button
            onClick={() => setActiveTab('activities')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${
              activeTab === 'activities'
                ? 'bg-[#14243A] text-white shadow-md shadow-primary-900/30 ring-2 ring-primary-400'
                : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Browse All Activities</span>
          </button>
        </div>
      </div>

      {/* Main Discovery View */}
      {activeTab === 'cities' ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#14243A] flex items-center gap-2">
              <Globe className="h-5 w-5 text-[#14243A]" />
              Destinations & Cities
            </h2>
          </div>
          <CitySearch />
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#14243A] flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#14243A]" />
              Activities & Attractions Worldwide
            </h2>
          </div>
          <ActivitySearch />
        </section>
      )}

      {/* Community Place Photos & Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
        <PlacePhotoUpload />
        <CommunityReviews />
      </section>
    </div>
  )
}
