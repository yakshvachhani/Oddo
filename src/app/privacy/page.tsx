import type { Metadata } from 'next'
import { ContactLink, LegalPage } from '@/components/layout/LegalPage'

export const metadata: Metadata = { title: 'Privacy Policy' }

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="27 December 2026">
      <p>
        Tripweave is a trip planner. This page says what it stores, who can see it and what is sent to other services.
        Questions and requests go to <ContactLink />.
      </p>

      <h2>What is stored about your account</h2>
      <ul>
        <li>Your email address, name, picture link, bio, preferred currency and when the account was created.</li>
        <li>Whether the account is an administrator or has been suspended.</li>
        <li>
          Sign-in is handled by Supabase. If you use a password, Supabase keeps it in protected (hashed) form; it is not
          in the app&apos;s own tables.
        </li>
        <li>
          If you sign in with Google, Google passes your name, email address, profile picture and Google account
          identifier to Supabase. Tripweave does not ask to read your Gmail, Drive, calendar or contacts.
        </li>
      </ul>

      <h2>What you add</h2>
      <ul>
        <li>Trips, day plans, places and their map positions.</li>
        <li>Budgets, expenses, who paid and how costs are split.</li>
        <li>
          Bookings, including confirmation numbers. Confirmation text you paste is read to fill in the form; the pasted
          text itself is not saved.
        </li>
        <li>Document titles, links and expiry dates (not the documents themselves).</li>
        <li>Packing lists, notes, journal entries, reviews and saved destinations.</li>
        <li>
          Photos you upload, kept in private storage. Photo files are stored as you send them, so they can include hidden
          details such as where they were taken.
        </li>
        <li>
          The email address, name and role of people you invite to a trip, even if they never sign up. Only invite people
          who are happy for you to do this.
        </li>
      </ul>
      <p>
        The app also keeps short-term usage counts to limit abuse, and a log of administrator actions that includes the
        email addresses involved.
      </p>

      <h2>Who can see it</h2>
      <ul>
        <li>
          People you add to a trip see its contents and the member list, including email addresses. Viewers do not see
          booking confirmation numbers. Your notes and documents are visible only to you.
        </li>
        <li>
          Anyone with a trip&apos;s public share link can see your name and picture, the trip title, description, cover,
          dates, cities, activities, times and places. Costs, bookings, notes and documents are not included. The owner
          can turn the link off.
        </li>
        <li>
          Reviews are visible to every signed-in user with your name, or the first part of your email address if you have
          not set a name.
        </li>
        <li>
          Administrators can see account names and email addresses, reviews, and each trip&apos;s title, owner, dates,
          status and member count.
        </li>
        <li>The people who run the site have access to its database and storage, so they can technically see what is stored.</li>
      </ul>

      <h2>Cookies and storage in your browser</h2>
      <ul>
        <li>Cookies keep you signed in. There are no advertising or analytics cookies and no tracking scripts.</li>
        <li>Your browser stores your packing templates and the last AI plan. These are removed when you log out.</li>
        <li>
          If you choose &ldquo;Save for offline&rdquo;, a copy of that trip (without booking confirmation numbers) is kept
          on the device for up to 7 days, or until you log out.
        </li>
      </ul>

      <h2>Other services that receive information</h2>
      <ul>
        <li>
          <strong>Supabase</strong> provides the database, sign-in, photo storage and live updates, and sends the account
          verification and password reset emails.
        </li>
        <li>
          <strong>The hosting provider</strong> (Render) runs the site and receives your requests, including your IP address.
        </li>
        <li>
          <strong>Google Gemini</strong>, only if the site has live AI turned on and you use the AI Planner: destinations,
          number of days, budget level, travel style, group type and anything you type as your wishes.
        </li>
        <li>
          <strong>OpenStreetMap</strong> (map images), <strong>Google Fonts</strong> (lettering), <strong>Unsplash</strong>{' '}
          and any other site whose picture link is used receive your IP address and the file requested when your browser
          loads them.
        </li>
        <li>
          When you choose to open WhatsApp, X, Google Calendar or a maps app from Tripweave, that service receives what is
          in the link, such as a trip or activity name, address or share link.
        </li>
      </ul>

      <h2>Keeping and deleting your data</h2>
      <p>
        Your data is kept until you delete it. <strong>Profile → Delete Account</strong> removes your profile, your trips
        and what is in them, your reviews and your saved destinations. It does <strong>not</strong> currently remove:
      </p>
      <ul>
        <li>your sign-in record at Supabase (signing in again starts an empty profile);</li>
        <li>uploaded photo files still in storage;</li>
        <li>journal entries, notes or documents you added to other people&apos;s trips;</li>
        <li>your name or email address where someone else recorded it on their trip or in a cost split;</li>
        <li>entries in the administrator log.</li>
      </ul>
      <p>
        To have these deleted too, or to ask for a copy or a correction of your data, email <ContactLink /> from the
        address on your account.
      </p>

      <h2>Changes</h2>
      <p>If this policy changes, this page and the date above are updated.</p>
    </LegalPage>
  )
}
