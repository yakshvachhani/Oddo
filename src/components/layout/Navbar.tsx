'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Compass,
  Plus,
  User,
  LogOut,
  MapPin,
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
  ]

  const displayName = profile?.fullName || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Traveler'
  const avatarLetter = displayName.charAt(0).toUpperCase()

  return (
    <header className="sticky top-0 z-40 bg-[#14243A] text-white border-b border-[#263F5B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center gap-2.5 font-serif text-2xl font-semibold text-white tracking-wide">
            <div className="h-9 w-9 rounded-lg bg-[#263F5B] border border-[#C6A66B]/40 text-[#C6A66B] flex items-center justify-center shrink-0">
              <Compass className="h-5 w-5" />
            </div>
            <span>GlobeTrotter</span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon
              const isActive = pathname === link.href || (link.href !== '/dashboard' && Boolean(pathname?.startsWith(link.href)))
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`
                    relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors
                    ${isActive
                      ? 'text-white bg-[#263F5B]'
                      : 'text-[#F8F6F1]/75 hover:text-white hover:bg-[#263F5B]/60'
                    }
                  `}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-[#C6A66B]' : 'text-[#F8F6F1]/60'}`} />
                  <span>{link.label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#C6A66B] rounded-full" />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Right Action Area */}
        <div className="flex items-center gap-3">
          {/* Only a shortcut: isAdmin comes from the database (/api/users/me), and every
              admin page and API checks it again on the server */}
          {profile?.isAdmin && (
            <Link
              href="/admin"
              className="hidden h-9 items-center gap-1.5 rounded-lg border border-gold/60 px-3 text-xs font-semibold text-gold transition-colors hover:bg-gold hover:text-navy lg:inline-flex"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin</span>
            </Link>
          )}

          {/* Quick "Create Trip" CTA */}
          <Link href="/trips/new" className="hidden sm:inline-flex">
            <Button size="sm" variant="accent" className="font-semibold">
              <Plus className="h-4 w-4" />
              <span>Create Trip</span>
            </Button>
          </Link>

          {/* User Avatar Menu Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center gap-2 p-1.5 rounded-full hover:bg-[#263F5B] transition-colors focus:outline-none focus:ring-2 focus:ring-[#C6A66B]"
              aria-expanded={isUserMenuOpen}
              aria-label="Account menu"
            >
              {profile?.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={profile.avatarUrl}
                  alt={displayName}
                  className="h-8 w-8 rounded-full object-cover border border-[#C6A66B]/50"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#263F5B] border border-[#C6A66B]/50 text-[#C6A66B] font-semibold text-xs flex items-center justify-center shrink-0">
                  {avatarLetter}
                </div>
              )}
              <span className="hidden xl:inline text-xs font-medium text-[#F8F6F1]/90 max-w-[120px] truncate">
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
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-[#EAE5DA] py-2 z-40">
                  <div className="px-4 py-2.5 border-b border-[#EAE5DA]">
                    <p className="text-xs uppercase tracking-wider text-muted font-semibold">Signed in as</p>
                    <p className="text-sm font-semibold text-[#14243A] truncate">{user?.email}</p>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/profile"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#252A31] hover:bg-[#F8F6F1] hover:text-[#14243A]"
                    >
                      <User className="h-4 w-4 text-muted" />
                      <span>Profile & Settings</span>
                    </Link>
                    <Link
                      href="/trips"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#252A31] hover:bg-[#F8F6F1] hover:text-[#14243A]"
                    >
                      <Layers className="h-4 w-4 text-muted" />
                      <span>My Travel Plans</span>
                    </Link>
                    <Link
                      href="/discover"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#252A31] hover:bg-[#F8F6F1] hover:text-[#14243A]"
                    >
                      <MapPin className="h-4 w-4 text-muted" />
                      <span>Explore Destinations</span>
                    </Link>
                  </div>

                  <div className="border-t border-[#EAE5DA] pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false)
                        logout()
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-50 text-left"
                    >
                      <LogOut className="h-4 w-4 text-red-600" />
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
            className="lg:hidden p-2 rounded-lg text-[#F8F6F1]/80 hover:bg-[#263F5B] focus:outline-none"
            aria-label="Toggle Navigation Menu"
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-[#263F5B] bg-[#14243A] max-h-[calc(100dvh-4rem)] overflow-y-auto px-4 pt-3 pb-6 space-y-1.5">
          {navLinks.map((link) => {
            const Icon = link.icon
            const isActive = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium
                  ${isActive
                    ? 'bg-[#263F5B] text-white border-l-2 border-[#C6A66B]'
                    : 'text-[#F8F6F1]/80 hover:bg-[#263F5B]/60'
                  }
                `}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-[#C6A66B]' : ''}`} />
                <span>{link.label}</span>
              </Link>
            )
          })}

          {profile?.isAdmin && (
            <Link
              href="/admin"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 rounded-lg border border-gold/60 px-4 py-2.5 text-sm font-semibold text-gold"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin</span>
            </Link>
          )}

          <div className="pt-3 border-t border-[#263F5B] flex flex-col gap-2">
            <Link href="/trips/new" onClick={() => setIsMobileMenuOpen(false)}>
              <Button variant="accent" className="w-full font-semibold">
                <Plus className="h-4 w-4" />
                <span>Create New Trip</span>
              </Button>
            </Link>
            <Button
              variant="secondary"
              onClick={() => {
                setIsMobileMenuOpen(false)
                logout()
              }}
              className="w-full text-red-700"
            >
              <LogOut className="h-4 w-4 text-red-600" />
              <span>Log Out</span>
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
