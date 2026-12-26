import Link from 'next/link'

export function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Legal" className={`flex items-center justify-center gap-5 ${className}`}>
      <Link href="/privacy" className="inline-flex min-h-[32px] items-center underline underline-offset-4">
        Privacy
      </Link>
      <Link href="/terms" className="inline-flex min-h-[32px] items-center underline underline-offset-4">
        Terms
      </Link>
    </nav>
  )
}
