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
      name: 'Tokyo',
      country: 'Japan',
      lat: 35.6762,
      lng: 139.6503,
      arrivalDate: '2026-04-10',
      departureDate: '2026-04-14',
      currency: 'JPY',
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
      <nav className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <span className="text-base font-bold text-slate-900">GlobeTrotter</span>
        <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
          <a href="/dashboard" className="text-slate-600 hover:text-slate-900">
            Dashboard
          </a>
          <a href="/trips" className="text-slate-600 hover:text-slate-900">
            My Trips
          </a>
          <a
            href="/login"
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-800"
          >
            Login / Account
          </a>
        </div>
      </nav>

      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{trip.title}</h1>
        <p className="text-sm text-slate-500">
          {trip.startDate} to {trip.endDate} • Home Currency: {trip.homeCurrency}
        </p>
      </header>

      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('planner')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            activeTab === 'planner'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Itinerary, Maps & AI
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('budget')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            activeTab === 'budget'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Budget & Expenses
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            activeTab === 'bookings'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Bookings & Docs
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('collaboration')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            activeTab === 'collaboration'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
