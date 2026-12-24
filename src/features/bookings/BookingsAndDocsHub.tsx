'use client';

import React, { useEffect, useState } from 'react';
import { Booking, BookingType, DocumentType, TravelDocument, Trip } from '@/types/trip';
import { downloadTextFile, generateIcsCalendar } from '@/services/exportService';

interface BookingsAndDocsHubProps {
  trip: Trip;
  initialBookings?: Booking[];
  initialDocuments?: TravelDocument[];
}

const OFFLINE_CACHE_KEY_PREFIX = 'trip_offline_cache_';

export const BookingsAndDocsHub: React.FC<BookingsAndDocsHubProps> = ({
  trip,
  initialBookings = [],
  initialDocuments = [],
}) => {
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [documents, setDocuments] = useState<TravelDocument[]>(initialDocuments);
  const [offlineSavedAt, setOfflineSavedAt] = useState<string | null>(null);

  // Booking form
  const [bType, setBType] = useState<BookingType>('flight');
  const [bTitle, setBTitle] = useState('');
  const [bProvider, setBProvider] = useState('');
  const [bConfirm, setBConfirm] = useState('');
  const [bStart, setBStart] = useState('');
  const [bLocation, setBLocation] = useState('');
  const [rawImportText, setRawImportText] = useState('');

  // Document form
  const [docType, setDocType] = useState<DocumentType>('passport');
  const [docTitle, setDocTitle] = useState('');
  const [docUrl, setDocUrl] = useState('');

  useEffect(() => {
    try {
      const cached = localStorage.getItem(`${OFFLINE_CACHE_KEY_PREFIX}${trip.id}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.savedAt) setOfflineSavedAt(parsed.savedAt);
      }
    } catch {
      // ignore storage errors
    }
  }, [trip.id]);

  const handleSaveOffline = () => {
    try {
      const savedAt = new Date().toLocaleString();
      localStorage.setItem(
        `${OFFLINE_CACHE_KEY_PREFIX}${trip.id}`,
        JSON.stringify({ trip, bookings, documents, savedAt })
      );
      setOfflineSavedAt(savedAt);
    } catch {
      // ignore storage errors
    }
  };

  const handleParseConfirmation = () => {
    if (!rawImportText.trim()) return;
    const pnrMatch = rawImportText.match(/(?:PNR|Confirmation|Ref)[:\s#]*([A-Z0-9]{5,10})/i);
    if (pnrMatch) setBConfirm(pnrMatch[1].toUpperCase());
    if (!bTitle) {
      const firstLine = rawImportText.split('\n')[0]?.trim().slice(0, 50);
      if (firstLine) setBTitle(firstLine);
    }
    setRawImportText('');
  };

  const handleAddBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim() || !bStart) return;
    const next: Booking = {
      id: `bk-${Date.now()}`,
      tripId: trip.id,
      type: bType,
      title: bTitle.trim(),
      provider: bProvider.trim() || undefined,
      confirmationNumber: bConfirm.trim() || undefined,
      startDateTime: bStart,
      location: bLocation.trim() || undefined,
    };
    setBookings((prev) => [next, ...prev]);
    setBTitle('');
    setBProvider('');
    setBConfirm('');
    setBStart('');
    setBLocation('');
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    const next: TravelDocument = {
      id: `doc-${Date.now()}`,
      tripId: trip.id,
      type: docType,
      title: docTitle.trim(),
      fileUrl: docUrl.trim() || '#',
      uploadedByMemberId: trip.members[0]?.id ?? 'owner',
      uploadedAt: new Date().toISOString().split('T')[0],
    };
    setDocuments((prev) => [next, ...prev]);
    setDocTitle('');
    setDocUrl('');
  };

  const handleExportIcs = () => {
    const ics = generateIcsCalendar(trip, bookings);
    downloadTextFile(`${trip.title.replace(/\s+/g, '_')}.ics`, ics, 'text/calendar');
  };

  return (
    <div className="space-y-6">
      {/* Offline & Export Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE5DA] bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-[#14243A]">
            Offline Access & Exports
          </h2>
          <p className="text-xs text-[#77808C]">
            {offlineSavedAt
              ? `Cached offline at ${offlineSavedAt}`
              : 'Save this trip locally for offline access without internet.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSaveOffline}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
          >
            Save Offline
          </button>
          <button
            type="button"
            onClick={handleExportIcs}
            className="rounded-lg bg-[#263F5B] px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            Export Calendar (.ics)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg border border-[#EAE5DA] bg-white px-3 py-1.5 text-xs font-medium text-[#252A31] hover:bg-[#F8F6F1]"
          >
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Email / Text Confirmation Parser */}
      <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
        <h3 className="mb-2 text-sm font-semibold text-[#14243A]">
          Quick Import from Confirmation Email / Text
        </h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <textarea
            rows={2}
            placeholder="Paste flight or hotel confirmation text (e.g. Confirmation: ABC1234)..."
            value={rawImportText}
            onChange={(e) => setRawImportText(e.target.value)}
            className="w-full rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={handleParseConfirmation}
            className="shrink-0 rounded-lg bg-[#14243A] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Auto-Fill
          </button>
        </div>
      </div>

      {/* Add Booking */}
      <form
        onSubmit={handleAddBooking}
        className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm"
      >
        <h3 className="mb-3 text-base font-semibold text-[#14243A]">Add Reservation</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select
            value={bType}
            onChange={(e) => setBType(e.target.value as BookingType)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm capitalize"
          >
            <option value="flight">Flight</option>
            <option value="hotel">Hotel</option>
            <option value="car_rental">Car Rental</option>
            <option value="train">Train</option>
            <option value="activity">Activity</option>
            <option value="other">Other</option>
          </select>
          <input
            type="text"
            placeholder="Title (e.g. Indigo 6E-204)"
            value={bTitle}
            onChange={(e) => setBTitle(e.target.value)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
            required
          />
          <input
            type="text"
            placeholder="Provider (e.g. Marriott, Delta)"
            value={bProvider}
            onChange={(e) => setBProvider(e.target.value)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Confirmation / PNR #"
            value={bConfirm}
            onChange={(e) => setBConfirm(e.target.value)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
          />
          <input
            type="datetime-local"
            value={bStart}
            onChange={(e) => setBStart(e.target.value)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
            required
          />
          <input
            type="text"
            placeholder="Location / Terminal"
            value={bLocation}
            onChange={(e) => setBLocation(e.target.value)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="mt-3 rounded-lg bg-[#14243A] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Save Booking
        </button>
      </form>

      {/* Bookings & Documents Lists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-[#14243A]">
            Reservations ({bookings.length})
          </h3>
          {bookings.length === 0 ? (
            <p className="text-sm text-[#77808C]">No bookings added yet.</p>
          ) : (
            <ul className="space-y-3">
              {bookings.map((b) => (
                <li key={b.id} className="rounded-lg border border-[#EAE5DA] bg-[#F8F6F1] p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#14243A]">{b.title}</span>
                    <span className="rounded bg-slate-200 px-2 py-0.5 text-xs uppercase">
                      {b.type.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#77808C]">
                    {new Date(b.startDateTime).toLocaleString()}
                    {b.location ? ` • ${b.location}` : ''}
                  </p>
                  {b.confirmationNumber && (
                    <p className="mt-1 text-xs font-medium text-indigo-700">
                      Ref: {b.confirmationNumber}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-[#14243A]">
            Travel Documents ({documents.length})
          </h3>
          <form onSubmit={handleAddDocument} className="mb-4 flex flex-wrap gap-2">
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentType)}
              className="rounded-lg border border-[#EAE5DA] px-2.5 py-1.5 text-sm capitalize"
            >
              <option value="passport">Passport</option>
              <option value="visa">Visa</option>
              <option value="ticket">Ticket</option>
              <option value="insurance">Insurance</option>
              <option value="other">Other</option>
            </select>
            <input
              type="text"
              placeholder="Document name"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="flex-1 rounded-lg border border-[#EAE5DA] px-3 py-1.5 text-sm"
              required
            />
            <button
              type="submit"
              className="rounded-lg bg-[#14243A] px-3 py-1.5 text-sm font-medium text-white"
            >
              Add
            </button>
          </form>
          {documents.length === 0 ? (
            <p className="text-sm text-[#77808C]">No documents uploaded yet.</p>
          ) : (
            <ul className="space-y-2">
              {documents.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between rounded-lg bg-[#F8F6F1] px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-[#14243A]">{d.title}</p>
                    <p className="text-xs text-[#77808C] capitalize">
                      {d.type} • Added {d.uploadedAt}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
