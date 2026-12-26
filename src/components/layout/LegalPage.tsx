import Link from 'next/link'
import { Compass } from 'lucide-react'
import { LegalLinks } from '@/components/layout/LegalLinks'

export const CONTACT_EMAIL = 'yakshvachhani1@gmail.com'

export function ContactLink() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="break-all font-semibold text-navy underline underline-offset-4">
      {CONTACT_EMAIL}
    </a>
  )
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ivory text-ink">
      <header className="border-b border-sand bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-serif text-2xl font-semibold text-navy">
            <Compass className="h-5 w-5" />
            <span>Tripweave</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="font-serif text-3xl font-semibold text-navy sm:text-4xl">{title}</h1>
        <p className="mt-2 text-xs text-muted">Last updated: {updated}</p>
        <div className="mt-6 space-y-3 text-sm leading-relaxed [&_h2]:pt-5 [&_h2]:font-serif [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-navy [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
          {children}
        </div>
      </main>
      <footer className="border-t border-sand bg-white py-6 text-xs text-muted">
        <LegalLinks />
      </footer>
    </div>
  )
}
