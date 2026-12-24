'use client';

import React, { useState } from 'react';
import { Trip } from '@/types/trip';
import { BudgetDashboard } from '@/features/budget';
import { BookingsAndDocsHub } from '@/features/bookings';
import { CollaborationAndJournal } from '@/features/collaboration';
import TripPlannerPage from '../../Oddo/src/pages/TripPlannerPage';

const SAMPLE_TRIP: Trip = {
  id: 'trip-1',
  title: 'Tokyo & Kyoto Adventure',
  startDate: '2026-04-10',
  endDate: '2026-04-18',
  homeCurrency: 'USD',
  destinations: [
    {
      id: 'dest-1',
      city: 'Tokyo',
      country: 'Japan',
      countryCode: 'JP',
      coordinates: { lat: 35.6762, lng: 139.6503 },
    },
  ],
  members: [
    { id: 'm1', name: 'Alex', email: 'alex@example.com', role: 'owner' },
    { id: 'm2', name: 'Sam', email: 'sam@example.com', role: 'editor' },
  ],
  isPublic: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

type TabKey = 'planner' | 'budget' | 'bookings' | 'collaboration';

export default function TripFinanceAndDocsPage({
  trip = SAMPLE_TRIP,
}: {
  trip?: Trip;
}) {
  const [activeTab, setActiveTab] = useState<TabKey>('planner');

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE5DA] bg-white px-4 py-3 shadow-sm">
        <span className="text-base font-bold text-[#14243A]">GlobeTrotter</span>
        <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
          <a href="/dashboard" className="text-[#77808C] hover:text-[#14243A]">
            Dashboard
          </a>
          <a href="/trips" className="text-[#77808C] hover:text-[#14243A]">
            My Trips
          </a>
          <a
            href="/login"
            className="rounded-lg bg-[#14243A] px-3 py-1.5 text-white hover:bg-slate-800"
          >
            Login / Account
          </a>
        </div>
      </nav>

      <header className="mb-6">
        <h1 className="text-2xl font-bold text-[#14243A]">{trip.title}</h1>
        <p className="text-sm text-[#77808C]">
          {trip.startDate} to {trip.endDate} • Home Currency: {trip.homeCurrency}
        </p>
      </header>

      <div className="mb-6 flex flex-wrap gap-2 border-b border-[#EAE5DA] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('planner')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            activeTab === 'planner'
              ? 'bg-[#14243A] text-white'
              : 'bg-[#F1EDE4] text-[#252A31] hover:bg-slate-200'
          }`}
        >
          Itinerary, Maps & AI
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('budget')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            activeTab === 'budget'
              ? 'bg-[#14243A] text-white'
              : 'bg-[#F1EDE4] text-[#252A31] hover:bg-slate-200'
          }`}
        >
          Budget & Expenses
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            activeTab === 'bookings'
              ? 'bg-[#14243A] text-white'
              : 'bg-[#F1EDE4] text-[#252A31] hover:bg-slate-200'
          }`}
        >
          Bookings & Docs
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('collaboration')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            activeTab === 'collaboration'
              ? 'bg-[#14243A] text-white'
              : 'bg-[#F1EDE4] text-[#252A31] hover:bg-slate-200'
          }`}
        >
          Collaboration & Journal
        </button>
      </div>

      {activeTab === 'planner' && <TripPlannerPage />}

      {activeTab === 'budget' && (
        <BudgetDashboard
          tripId={trip.id}
          homeCurrency={trip.homeCurrency}
          members={trip.members}
        />
      )}

      {activeTab === 'bookings' && <BookingsAndDocsHub trip={trip} />}

      {activeTab === 'collaboration' && <CollaborationAndJournal trip={trip} />}
    </div>
  );
}
