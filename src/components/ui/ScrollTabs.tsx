'use client'

import * as React from 'react'
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'

export interface ScrollTab {
  key: string
  label: string
  icon: LucideIcon
  /** Small extra after the label, e.g. a count */
  badge?: React.ReactNode
  /** Link tabs navigate; tabs without href call onSelect */
  href?: string
}

interface ScrollTabsProps {
  tabs: ScrollTab[]
  activeKey?: string
  onSelect?: (key: string) => void
  label: string
}

/** One-line tab bar that swipes sideways when it doesn't fit and keeps the active tab in view. */
export function ScrollTabs({ tabs, activeKey, onSelect, label }: ScrollTabsProps) {
  const barRef = React.useRef<HTMLElement>(null)

  React.useEffect(() => {
    const bar = barRef.current
    const active = bar?.querySelector<HTMLElement>('[aria-current="page"]')
    // Scroll only the bar (scrollIntoView would also move the page)
    if (bar && active) bar.scrollLeft = active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2
  }, [activeKey])

  return (
    <nav
      ref={barRef}
      aria-label={label}
      className="no-scrollbar relative flex snap-x gap-1 overflow-x-auto overscroll-x-contain rounded-xl border-b border-sand bg-white px-2 shadow-luxury sm:px-4 lg:flex-wrap"
    >
      {tabs.map(({ key, label: text, icon: Icon, badge, href }) => {
        const isActive = key === activeKey
        const className = `relative flex min-h-[48px] shrink-0 snap-start items-center gap-2 whitespace-nowrap px-3.5 text-sm lg:px-3 transition-colors ${
          isActive ? 'font-semibold text-navy' : 'font-medium text-muted hover:text-navy'
        }`
        const content = (
          <>
            <Icon className={`h-4 w-4 ${isActive ? 'text-gold' : ''}`} />
            <span>{text}</span>
            {badge}
            {isActive && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-gold" />}
          </>
        )
        return href ? (
          <Link key={key} href={href} aria-current={isActive ? 'page' : undefined} className={className}>
            {content}
          </Link>
        ) : (
          <button
            key={key}
            type="button"
            onClick={() => onSelect?.(key)}
            aria-current={isActive ? 'page' : undefined}
            className={className}
          >
            {content}
          </button>
        )
      })}
    </nav>
  )
}
