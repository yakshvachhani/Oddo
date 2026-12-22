'use client'

// ============================================================
// Navigation Bar Component
// Owner: Dhanvi / Yaksh
// ============================================================

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Compass,
  Plus,
  User,
  LogOut,
  MapPin,
  Calendar,
  Layers,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useProfile } from '@/hooks/useProfile'
import { Button } from '@/components/ui/Button'

export function Navbar() {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const { profile } = useProfile()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: Compass },
    { href: '/trips', label: 'My Trips', icon: Layers },
    { href: '/discover', label: 'Discover', icon: MapPin },
    { href: '/profile', label: 'Profile', icon: User },
    ...(profile?.isAdmin ? [{ href: '/admin', label: 'Admin', icon: ShieldCheck }] : []),
  ]

  const displayName = profile?.fullName || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Traveler'
  const avatarLetter = displayName.charAt(0).toUpperCase()

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2.5 font-black text-xl text-primary-600 tracking-tight">
            <div className="h-9 w-9 rounded-xl bg-primary-600 text-white flex items-center justify-center shadow-sm shadow-primary-500/20">
              <Compass className="h-5 w-5" />
            </div>
            <span>GlobeTrotter</span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon
              const isActive = pathname === link.href || (link.href !== '/dashboard' && pathname.startsWith(link.href))
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`
                    flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all
                    ${isActive
                      ? 'bg-primary-50 text-primary-700 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }
                  `}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-primary-600' : 'text-slate-400'}`} />
                  <span>{link.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Right Action Area */}
        <div className="flex items-center gap-3">
          {/* Quick "Create Trip" CTA */}
          <Link href="/trips/new" className="hidden sm:inline-flex">
            <Button size="sm" variant="primary" className="font-bold shadow-sm shadow-primary-500/20">
              <Plus className="h-4 w-4 mr-1" />
              <span>Create Trip</span>
            </Button>
          </Link>

          {/* User Avatar Menu Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center gap-2 p-1.5 rounded-full hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500"
              aria-expanded={isUserMenuOpen}
            >
              {profile?.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={profile.avatarUrl}
                  alt={displayName}
                  className="h-8 w-8 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-primary-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                  {avatarLetter}
                </div>
              )}
              <span className="hidden lg:inline text-xs font-semibold text-slate-700 max-w-[120px] truncate">
                {displayName}
              </span>
            </button>

            {/* Dropdown Box */}
            {isUserMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setIsUserMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200/80 py-2 z-40 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-xs text-slate-500 font-medium">Signed in as</p>
                    <p className="text-sm font-bold text-slate-900 truncate">{user?.email}</p>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/profile"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <User className="h-4 w-4 text-slate-400" />
                      <span>Profile & Settings</span>
                    </Link>
                    <Link
                      href="/trips"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <Layers className="h-4 w-4 text-slate-400" />
                      <span>My Travel Plans</span>
                    </Link>
                    <Link
                      href="/discover"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <MapPin className="h-4 w-4 text-slate-400" />
                      <span>Explore Destinations</span>
                    </Link>
                  </div>

                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false)
                        logout()
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 text-left"
                    >
                      <LogOut className="h-4 w-4 text-red-500" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 focus:outline-none"
            aria-label="Toggle Navigation Menu"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2">
          {navLinks.map((link) => {
            const Icon = link.icon
            const isActive = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold
                  ${isActive
                    ? 'bg-primary-50 text-primary-700 font-bold'
                    : 'text-slate-700 hover:bg-slate-50'
                  }
                `}
              >
                <Icon className="h-4 w-4" />
                <span>{link.label}</span>
              </Link>
            )
          })}

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            <Link href="/trips/new" onClick={() => setIsMobileMenuOpen(false)}>
              <Button className="w-full font-bold">
                <Plus className="h-4 w-4 mr-1" />
                <span>Create New Trip</span>
              </Button>
            </Link>
            <Button
              variant="secondary"
              onClick={() => {
                setIsMobileMenuOpen(false)
                logout()
              }}
              className="w-full text-red-600 font-semibold"
            >
              <LogOut className="h-4 w-4 mr-1 text-red-500" />
              <span>Log Out</span>
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
