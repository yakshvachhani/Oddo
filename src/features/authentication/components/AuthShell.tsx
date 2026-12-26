'use client'

import React from 'react'
import Link from 'next/link'
import { Compass } from 'lucide-react'
import { LegalLinks } from '@/components/layout/LegalLinks'

interface AuthShellProps {
  title: string
  subtitle: string
  children: React.ReactNode
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-[#F8F6F1] text-[#252A31] flex flex-col lg:flex-row">
      {/* Left Editorial Panel (Desktop) */}
      <aside className="hidden lg:flex lg:w-[46%] bg-[#14243A] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3 font-serif text-2xl font-semibold tracking-wide text-white">
            <div className="h-10 w-10 rounded-lg bg-[#263F5B] border border-[#C6A66B]/40 text-[#C6A66B] flex items-center justify-center shrink-0">
              <Compass className="h-5 w-5" />
            </div>
            <span>Tripweave</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#263F5B] border border-[#C6A66B]/30 text-[#C6A66B] text-xs font-medium tracking-wider uppercase">
            <span>Bespoke Travel Planning</span>
          </div>
          <h1 className="font-serif text-4xl xl:text-5xl font-semibold leading-tight text-white">
            Curate every mile with timeless precision.
          </h1>
          <p className="text-sm text-[#F8F6F1]/75 leading-relaxed">
            Organize multi-city itineraries, track travel budgets, coordinate calendars, and preserve your journey notes in one refined sanctuary.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-[#F8F6F1]/60">
          <span>Itineraries</span>
          <span className="h-1 w-1 rounded-full bg-[#C6A66B]" />
          <span>Budgets</span>
          <span className="h-1 w-1 rounded-full bg-[#C6A66B]" />
          <span>Calendars</span>
          <span className="h-1 w-1 rounded-full bg-[#C6A66B]" />
          <span>Destinations</span>
        </div>

        {/* Subtle Compass Watermark */}
        <div className="absolute -right-20 -bottom-20 opacity-[0.05] pointer-events-none">
          <Compass className="w-[28rem] h-[28rem] text-[#C6A66B]" />
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="flex-1 flex flex-col justify-center items-center px-4 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-md space-y-6 animate-in fade-in duration-300">
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex justify-center">
            <Link href="/" className="inline-flex items-center gap-2.5 font-serif text-2xl font-semibold text-[#14243A]">
              <div className="h-9 w-9 rounded-lg bg-[#14243A] text-[#C6A66B] flex items-center justify-center shrink-0">
                <Compass className="h-5 w-5" />
              </div>
              <span>Tripweave</span>
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE5DA] shadow-luxury p-7 sm:p-9 space-y-6">
            <div className="space-y-1.5 text-center sm:text-left">
              <h2 className="font-serif text-3xl font-semibold text-[#14243A] tracking-tight">
                {title}
              </h2>
              <p className="text-sm text-muted">{subtitle}</p>
            </div>

            {children}
          </div>

          <LegalLinks className="text-xs text-muted" />
        </div>
      </main>
    </div>
  )
}

export function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  )
}

export function AppleIcon() {
  return (
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  )
}
