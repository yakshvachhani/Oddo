import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactLink, LegalPage } from '@/components/layout/LegalPage'

export const metadata: Metadata = { title: 'Terms of Use' }

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use" updated="27 December 2026">
      <p>By creating an account or using Tripweave you agree to these terms.</p>

      <h2>What Tripweave does</h2>
      <p>
        It helps you plan trips, track costs and share plans. It does not sell, book or pay for travel, and it does not
        move money: &ldquo;who owes whom&rdquo; and &ldquo;settled&rdquo; are only records.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Give an email address you control and keep your sign-in details to yourself.</li>
        <li>You can delete your account from your profile. The <Link href="/privacy" className="underline">Privacy Policy</Link> says what remains.</li>
      </ul>

      <h2>Your content</h2>
      <ul>
        <li>What you add stays yours. You allow the site to store it and show it to the people you share it with.</li>
        <li>Only add content you have the right to use, and only share other people&apos;s details with their agreement.</li>
        <li>Anyone who has a public share link or an invite link can pass it on. Turn links off when you no longer want them used.</li>
      </ul>

      <h2>Acceptable use</h2>
      <p>
        Do not break the law with the site, post abusive, misleading or infringing content, try to reach other people&apos;s
        data, or disrupt the service. Administrators may hide or delete reviews and may suspend an account.
      </p>

      <h2>Check before you travel</h2>
      <p>
        Plans (including AI suggestions), costs, currency conversions (fixed, approximate rates), maps, travel times and
        expiry warnings can be wrong or out of date. Confirm prices, opening hours, entry rules and documents with the
        official source.
      </p>

      <h2>The service</h2>
      <p>
        Tripweave is provided as it is, without any guarantee that it will always be available or free of mistakes. It may
        change or stop, so keep your own copy of anything important. As far as the law allows, the people who run it are
        not responsible for losses from using it.
      </p>

      <h2>Changes and contact</h2>
      <p>If these terms change, this page and the date above are updated. Questions: <ContactLink />.</p>
    </LegalPage>
  )
}
