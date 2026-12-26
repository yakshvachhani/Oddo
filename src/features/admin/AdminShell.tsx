'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ArrowLeft, Compass, LayoutDashboard, LogOut, MapPinned, Menu, Route, ScrollText, ServerCog, ShieldCheck, Star, Users, X,
  type LucideIcon,
} from 'lucide-react'
import { OfflineSync } from '@/components/offline/OfflineSync'
import { useAuth } from '@/hooks/useAuth'

const NAV: Array<{ section: string; items: Array<{ href: string; label: string; icon: LucideIcon }> }> = [
  { section: 'Insights', items: [{ href: '/admin', label: 'Overview', icon: LayoutDashboard }] },
  {
    section: 'Manage',
    items: [
      { href: '/admin/users', label: 'Users', icon: Users },
      { href: '/admin/trips', label: 'Trips', icon: Route },
      { href: '/admin/reviews', label: 'Reviews', icon: Star },
      { href: '/admin/places', label: 'Cities & activities', icon: MapPinned },
    ],
  },
  {
    section: 'Operations',
    items: [
      { href: '/admin/system', label: 'System', icon: ServerCog },
      { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
    ],
  },
]

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5 text-white">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/40 bg-ocean text-gold">
        <Compass className="h-5 w-5" />
      </span>
      <span className="font-serif text-lg font-semibold tracking-wide">GlobeTrotter</span>
      <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-navy">
        <ShieldCheck className="h-3 w-3" />
        Admin
      </span>
    </Link>
  )
}

function NavContent({ email, onNavigate }: { email: string; onNavigate?: () => void }) {
  const pathname = usePathname()
  const { logout } = useAuth()
  const row = 'flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold'
  return (
    <>
      <nav aria-label="Admin" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV.map(({ section, items }) => (
          <div key={section}>
            <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wider text-gold">{section}</p>
            <ul className="space-y-1">
              {items.map(({ href, label, icon: Icon }) => {
                const active = pathname === href
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={`${row} border-l-2 ${active ? 'border-gold bg-ocean text-white' : 'border-transparent text-ivory/80 hover:bg-ocean/60 hover:text-white'}`}
                    >
                      <Icon className={`h-4 w-4 ${active ? 'text-gold' : ''}`} />
                      {label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-1 border-t border-ocean px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <p className="truncate px-3 pb-1 text-xs text-ivory/70" title={email}>{email}</p>
        <Link href="/dashboard" onClick={onNavigate} className={`${row} text-ivory/80 hover:bg-ocean/60 hover:text-white`}>
          <ArrowLeft className="h-4 w-4 text-gold" />
          Back to site
        </Link>
        <button type="button" onClick={() => void logout()} className={`${row} text-ivory/80 hover:bg-ocean/60 hover:text-white`}>
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </>
  )
}

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const openButton = React.useRef<HTMLButtonElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!open) return
    const opener = openButton.current
    panel.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key !== 'Tab' || !panel.current) return
      // Keep the keyboard inside the open menu
      const stops = panel.current.querySelectorAll<HTMLElement>('a, button')
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1]
      if (document.activeElement === edge) {
        e.preventDefault()
        ;(e.shiftKey ? stops[stops.length - 1] : stops[0]).focus()
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      opener?.focus()
    }
  }, [open])

  return (
    <div className="min-h-screen bg-ivory text-ink lg:pl-72">
      <OfflineSync />

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col bg-navy lg:flex">
        <div className="flex h-16 items-center border-b border-ocean px-4"><Brand /></div>
        <NavContent email={email} />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-ocean bg-navy px-4 lg:hidden">
        <Brand />
        <button
          ref={openButton}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open admin menu"
          aria-expanded={open}
          className="flex items-center justify-center rounded-lg text-ivory hover:bg-ocean"
        >
          <Menu className="h-6 w-6" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy-dark/60" onClick={() => setOpen(false)} />
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            className="absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col bg-navy shadow-2xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-ocean pl-4 pr-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-gold" /> Admin menu
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close admin menu"
                className="flex items-center justify-center rounded-lg text-ivory hover:bg-ocean"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavContent email={email} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
    </div>
  )
}
