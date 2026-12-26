import React from 'react'
import Link from 'next/link'
import { LegalLinks } from '@/components/layout/LegalLinks'
import {
  Compass,
  ArrowRight,
  MapPin,
  Calendar,
  Wallet,
  Sparkles,
  ShieldCheck,
  Globe,
  Layers,
  Clock,
  CheckCircle2,
  Camera,
  Star,
} from 'lucide-react'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

const SIGNATURE_DESTINATIONS = [
  {
    city: 'Kyoto',
    country: 'Japan',
    tagline: 'Autumn temples, private ryokans & tea ceremonies',
    duration: '6 Days',
    dailyEstimate: '$240 / day',
    accentBg: 'bg-[#14243A]',
    coords: '35.0116° N, 135.7681° E',
  },
  {
    city: 'Amalfi Coast',
    country: 'Italy',
    tagline: 'Cliffside terraces, coastal drives & Mediterranean dining',
    duration: '5 Days',
    dailyEstimate: '$310 / day',
    accentBg: 'bg-[#263F5B]',
    coords: '40.6333° N, 14.6029° E',
  },
  {
    city: 'Zermatt',
    country: 'Switzerland',
    tagline: 'Alpine rail journeys, glacier views & chalet retreats',
    duration: '4 Days',
    dailyEstimate: '$360 / day',
    accentBg: 'bg-[#4D5D4C]',
    coords: '46.0207° N, 7.7491° E',
  },
  {
    city: 'Marrakech',
    country: 'Morocco',
    tagline: 'Historic riads, desert sunsets & artisan souks',
    duration: '5 Days',
    dailyEstimate: '$165 / day',
    accentBg: 'bg-[#1E334F]',
    coords: '31.6295° N, 7.9811° W',
  },
]

const PILLARS = [
  {
    number: '01',
    title: 'Split-Screen Itinerary & Map',
    description:
      'Arrange every day on a calm vertical timeline while an interactive map plots your stops, routes, and travel times side by side.',
    icon: Layers,
    highlights: ['Drag-and-drop day scheduling', 'Numbered map pins & route lines', 'Route optimization'],
  },
  {
    number: '02',
    title: 'Multi-Currency Budgets & Splits',
    description:
      'Track daily spending with visual progress rings, convert foreign currencies automatically, and settle group expenses without friction.',
    icon: Wallet,
    highlights: ['Animated budget rings', '170+ currency support', 'Simplified group settlements'],
  },
  {
    number: '03',
    title: 'Bookings, Calendars & Memories',
    description:
      'Keep confirmations, .ics calendar exports, private trip notes, place photos, and community reviews in one refined sanctuary.',
    icon: Calendar,
    highlights: ['One-click .ics calendar export', 'Place photo gallery', 'Community reviews'],
  },
]

export default async function HomePage() {
  let isAuthenticated = false
  try {
    const supabase = await createSupabaseServerClient()
    const { data } = await supabase.auth.getUser()
    isAuthenticated = Boolean(data?.user)
  } catch {
    isAuthenticated = false
  }

  return (
    <div className="min-h-screen bg-[#F8F6F1] text-[#252A31] flex flex-col">
      {/* ── Top Editorial Navigation ──────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-[#14243A] text-white border-b border-[#263F5B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 font-serif text-xl sm:text-2xl font-semibold tracking-wide text-white"
          >
            <div className="h-9 w-9 rounded-lg bg-[#263F5B] border border-[#C6A66B]/40 text-[#C6A66B] flex items-center justify-center shrink-0">
              <Compass className="h-5 w-5" />
            </div>
            <span>Tripweave</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-8 text-xs font-medium uppercase tracking-widest text-[#F8F6F1]/75">
            <a href="#experience" className="hover:text-[#C6A66B] transition-colors">
              Experience
            </a>
            <a href="#destinations" className="hover:text-[#C6A66B] transition-colors">
              Destinations
            </a>
            <a href="#workspace" className="hover:text-[#C6A66B] transition-colors">
              Workspace
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-[#C6A66B] px-4 py-2 text-xs font-semibold text-[#14243A] hover:bg-[#D4BA88] transition-colors"
              >
                <span>
                  <span className="hidden sm:inline">Open </span>Dashboard
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center whitespace-nowrap px-1 sm:px-3.5 py-2 text-xs font-medium text-[#F8F6F1]/90 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C6A66B] px-4 py-2 text-xs font-semibold text-[#14243A] hover:bg-[#D4BA88] transition-colors"
                >
                  <span>
                    Start<span className="hidden sm:inline"> Planning</span>
                  </span>
                  <ArrowRight className="hidden h-3.5 w-3.5 sm:block" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ── Hero Section ─────────────────────────────────────────── */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-6 space-y-7">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#EAE5DA] shadow-sm text-xs font-semibold uppercase tracking-widest text-[#14243A]">
                <Sparkles className="h-3.5 w-3.5 text-[#C6A66B]" />
                <span>Bespoke Travel Architecture</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#14243A] leading-[1.08] tracking-tight">
                Journeys crafted with timeless precision.
              </h1>

              <p className="text-base sm:text-lg text-muted leading-relaxed max-w-xl">
                Unite your day-by-day itinerary, interactive map, multi-currency budget, group splits, and travel memories inside one calm, editorial workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  href={isAuthenticated ? '/trips/new' : '/signup'}
                  className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#14243A] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#263F5B] transition-colors shadow-luxury"
                >
                  <span>{isAuthenticated ? 'Create New Trip' : 'Begin Your Journey'}</span>
                  <ArrowRight className="h-4 w-4 text-[#C6A66B]" />
                </Link>
                <Link
                  href="/discover"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-white border border-[#EAE5DA] px-6 py-3.5 text-sm font-medium text-[#14243A] hover:bg-[#F1EDE4] transition-colors"
                >
                  <Globe className="h-4 w-4 text-[#263F5B]" />
                  <span>Explore Destinations</span>
                </Link>
              </div>

              <div className="pt-4 border-t border-[#EAE5DA] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#879786]" />
                  Private &amp; Secure Workspace
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#879786]" />
                  Split-Screen Live Maps
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Wallet className="h-4 w-4 text-[#879786]" />
                  Multi-Currency &amp; Group Splits
                </span>
              </div>
            </div>

            {/* Right Editorial Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-white border border-[#EAE5DA] shadow-luxury-hover overflow-hidden">
                {/* Preview Card Top Bar */}
                <div className="bg-[#14243A] px-6 py-5 text-white flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#C6A66B]">
                      Featured Itinerary
                    </p>
                    <h2 className="font-serif text-2xl font-semibold mt-0.5">
                      Autumn in Kyoto &amp; Hakone
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#263F5B] border border-[#C6A66B]/30 px-3 py-1 text-xs font-medium text-[#F8F6F1]">
                    6 Days · Luxury
                  </span>
                </div>

                {/* Preview Card Body */}
                <div className="p-6 space-y-5">
                  {/* Mini Tabs */}
                  <div className="flex items-center gap-5 border-b border-[#EAE5DA] pb-3 text-xs font-medium text-muted">
                    <span className="text-[#14243A] font-semibold border-b-2 border-[#C6A66B] pb-3 -mb-[13px]">
                      Itinerary
                    </span>
                    <span>Map</span>
                    <span>Calendar</span>
                    <span>Budget &amp; Splits</span>
                  </div>

                  {/* Timeline Items */}
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3 rounded-xl bg-[#F8F6F1] border border-[#EAE5DA] p-3.5">
                      <div className="flex items-start gap-3">
                        <span className="h-6 w-6 rounded-full bg-[#14243A] text-[#C6A66B] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          1
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[#14243A]">
                            Arashiyama Bamboo Grove
                          </p>
                          <p className="text-sm text-muted flex items-center gap-1.5 mt-0.5">
                            <Clock className="h-3 w-3 text-[#879786]" />
                            <span>8:00 AM · Sightseeing</span>
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#14243A]">$0</span>
                    </div>

                    <div className="flex items-start justify-between gap-3 rounded-xl bg-white border border-[#EAE5DA] p-3.5">
                      <div className="flex items-start gap-3">
                        <span className="h-6 w-6 rounded-full bg-[#263F5B] text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          2
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[#14243A]">
                            Kaiseki Lunch at Kikunoi
                          </p>
                          <p className="text-sm text-muted flex items-center gap-1.5 mt-0.5">
                            <Clock className="h-3 w-3 text-[#879786]" />
                            <span>12:30 PM · Fine Dining</span>
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#14243A]">$185</span>
                    </div>

                    <div className="flex items-start justify-between gap-3 rounded-xl bg-white border border-[#EAE5DA] p-3.5">
                      <div className="flex items-start gap-3">
                        <span className="h-6 w-6 rounded-full bg-sage-ink text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          3
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[#14243A]">
                            Aman Kyoto Check-In &amp; Onsen
                          </p>
                          <p className="text-sm text-muted flex items-center gap-1.5 mt-0.5">
                            <CheckCircle2 className="h-3 w-3 text-[#879786]" />
                            <span>3:30 PM · Confirmed</span>
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#14243A]">$920</span>
                    </div>
                  </div>

                  {/* Budget & Community Footer Strip */}
                  <div className="pt-2 flex items-center justify-between gap-4 border-t border-[#EAE5DA]">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full border-[3px] border-[#879786] flex items-center justify-center text-xs font-semibold text-[#14243A] shrink-0">
                        68%
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#14243A]">Daily Budget On Track</p>
                        <p className="text-sm text-muted">$2,720 of $4,000 USD</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-medium text-[#14243A]">
                      <Star className="h-3.5 w-3.5 fill-[#C6A66B] text-[#C6A66B]" />
                      <span>4.9</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Three Pillars Section ────────────────────────────────── */}
        <section id="experience" className="bg-white border-y border-[#EAE5DA] py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
                The Platform
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#14243A]">
                Everything a discerning traveler needs, without the clutter.
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                Designed to replace scattered spreadsheets, messy group chats, and disconnected booking emails with a single calm workflow.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon
                return (
                  <div
                    key={pillar.number}
                    className="rounded-2xl bg-[#F8F6F1] border border-[#EAE5DA] p-7 flex flex-col justify-between space-y-6 hover:border-[#C6A66B]/60 transition-colors"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-2xl font-semibold text-gold-ink">
                          {pillar.number}
                        </span>
                        <div className="h-10 w-10 rounded-xl bg-white border border-[#EAE5DA] text-[#14243A] flex items-center justify-center shrink-0">
                          <Icon className="h-5 w-5" />
                        </div>
                      </div>
                      <h3 className="font-serif text-2xl font-semibold text-[#14243A]">
                        {pillar.title}
                      </h3>
                      <p className="text-sm text-muted leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>

                    <ul className="space-y-2 pt-4 border-t border-[#EAE5DA] text-xs font-medium text-[#252A31]">
                      {pillar.highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#879786]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── Signature Destinations Showcase ──────────────────────── */}
        <section id="destinations" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
                Curated Guides
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#14243A]">
                Signature Destinations
              </h2>
            </div>
            <Link
              href="/discover"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14243A] hover:text-[#263F5B] transition-colors"
            >
              <span>Browse All Destinations</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#C6A66B]" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {SIGNATURE_DESTINATIONS.map((dest) => (
              <Link
                key={dest.city}
                href="/discover"
                className="group rounded-2xl bg-white border border-[#EAE5DA] shadow-luxury hover:shadow-luxury-hover transition-all overflow-hidden flex flex-col"
              >
                <div className={`${dest.accentBg} p-6 text-white space-y-6`}>
                  <div className="flex items-center justify-between text-xs uppercase tracking-wider text-white">
                    <span>{dest.country}</span>
                    <span className="font-semibold">{dest.duration}</span>
                  </div>
                  <div>
                    <h3 className="font-serif text-3xl font-semibold text-white group-hover:text-[#C6A66B] transition-colors">
                      {dest.city}
                    </h3>
                    <p className="text-sm text-white mt-1 font-mono">{dest.coords}</p>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <p className="text-sm text-muted leading-relaxed">{dest.tagline}</p>
                  <div className="pt-3 border-t border-[#EAE5DA] flex items-center justify-between text-xs">
                    <span className="text-muted">Est. Mid-Range</span>
                    <span className="font-semibold text-[#14243A]">{dest.dailyEstimate}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ── Unified Workspace Band (Midnight Navy) ───────────────── */}
        <section id="workspace" className="bg-[#14243A] text-white py-20 border-y border-[#263F5B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C6A66B]">
                Unified Trip Hub
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white leading-tight">
                From first inspiration to final settlement.
              </h2>
              <p className="text-sm text-[#F8F6F1]/75 leading-relaxed">
                Every trip opens into a dedicated workspace with synchronized tabs for your itinerary, calendar, map, budget splits, booking vault, and community memories.
              </p>
              <div className="pt-2">
                <Link
                  href={isAuthenticated ? '/dashboard' : '/signup'}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C6A66B] px-5 py-3 text-sm font-semibold text-[#14243A] hover:bg-[#D4BA88] transition-colors"
                >
                  <span>{isAuthenticated ? 'Enter Your Workspace' : 'Create Free Account'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#263F5B]/60 border border-[#F8F6F1]/10 p-5 space-y-2">
                <Compass className="h-5 w-5 text-[#C6A66B]" />
                <h3 className="text-sm font-semibold text-white">AI-Assisted Itineraries</h3>
                <p className="text-sm text-[#F8F6F1]/70 leading-relaxed">
                  Generate structured day-by-day plans and refine pacing with natural conversation.
                </p>
              </div>
              <div className="rounded-xl bg-[#263F5B]/60 border border-[#F8F6F1]/10 p-5 space-y-2">
                <Calendar className="h-5 w-5 text-[#C6A66B]" />
                <h3 className="text-sm font-semibold text-white">Calendar &amp; .ics Sync</h3>
                <p className="text-sm text-[#F8F6F1]/70 leading-relaxed">
                  Switch seamlessly between monthly grids, timelines, and one-click calendar exports.
                </p>
              </div>
              <div className="rounded-xl bg-[#263F5B]/60 border border-[#F8F6F1]/10 p-5 space-y-2">
                <Camera className="h-5 w-5 text-[#C6A66B]" />
                <h3 className="text-sm font-semibold text-white">Place Photos &amp; Community</h3>
                <p className="text-sm text-[#F8F6F1]/70 leading-relaxed">
                  Upload photos of visited landmarks and read verified reviews from fellow travelers.
                </p>
              </div>
              <div className="rounded-xl bg-[#263F5B]/60 border border-[#F8F6F1]/10 p-5 space-y-2">
                <Wallet className="h-5 w-5 text-[#C6A66B]" />
                <h3 className="text-sm font-semibold text-white">Effortless Debt Settlement</h3>
                <p className="text-sm text-[#F8F6F1]/70 leading-relaxed">
                  Split expenses equally or by share and view simplified “who owes whom” balances.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Final Editorial CTA ──────────────────────────────────── */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
            Ready When You Are
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl font-semibold text-[#14243A]">
            Your next chapter awaits.
          </h2>
          <p className="text-sm sm:text-base text-muted max-w-xl mx-auto leading-relaxed">
            Sign in with Google{process.env.NEXT_PUBLIC_ENABLE_APPLE_LOGIN === 'true' ? ', Apple,' : ''} or email to start crafting your next itinerary in minutes.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              href={isAuthenticated ? '/trips/new' : '/signup'}
              className="inline-flex items-center gap-2 rounded-lg bg-[#14243A] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#263F5B] transition-colors shadow-luxury"
            >
              <span>{isAuthenticated ? 'Plan a New Trip' : 'Get Started Free'}</span>
              <ArrowRight className="h-4 w-4 text-[#C6A66B]" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#EAE5DA] px-7 py-3.5 text-sm font-medium text-[#14243A] hover:bg-[#F1EDE4] transition-colors"
            >
              <span>{isAuthenticated ? 'Go to Dashboard' : 'Sign In'}</span>
            </Link>
          </div>
        </section>
      </main>

      {/* ── Luxury Footer ────────────────────────────────────────── */}
      <footer className="bg-[#14243A] text-[#F8F6F1]/70 border-t border-[#263F5B] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5 font-serif text-lg text-white">
            <Compass className="h-4 w-4 text-[#C6A66B]" />
            <span>Tripweave</span>
          </div>
          <p>© {new Date().getFullYear()} Tripweave. Crafted for discerning travelers.</p>
          <div className="flex items-center gap-5">
            <Link href="/discover" className="inline-flex items-center hover:text-white transition-colors">
              Discover
            </Link>
            <Link href="/trips" className="inline-flex items-center hover:text-white transition-colors">
              Trips
            </Link>
            <Link href="/login" className="inline-flex items-center hover:text-white transition-colors">
              Sign In
            </Link>
          </div>
          <LegalLinks />
        </div>
      </footer>
    </div>
  )
}
