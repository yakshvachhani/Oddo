'use client';

// ============================================================
// BookingsAndDocsHub — persisted reservations & travel documents
// Backed by /api/trips/[tripId]/bookings and /documents
// ============================================================

import React, { useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { Pencil, Trash2 } from 'lucide-react';
import type {
  BookingType,
  DocumentCategory,
  Trip,
  TripBooking,
  TripDocument,
} from '@/types';
import { apiClient } from '@/lib/api/client';
import { downloadTextFile, generateIcsCalendar } from '@/services/exportService';
import { Spinner } from '@/components/ui/Spinner';
import { DocumentExpiryWarnings } from './DocumentExpiryWarnings';
import type { ParsedConfirmation } from '@/lib/bookings/parseConfirmation';
import { EditConflictNotice } from '@/components/ui/EditConflictNotice';
import { isEditConflict } from '@/lib/api/conflict';
import { formatDisplayDate, formatDateTime } from '@/lib/utils/date'

interface BookingsAndDocsHubProps {
  trip: Pick<Trip, 'id' | 'title' | 'endDate'>;
  /** Viewers: no add/edit/delete of reservations (and the API hides confirmation codes from them) */
  readOnly?: boolean;
}

const BOOKING_TYPE_LABELS: Record<BookingType, string> = {
  FLIGHT: 'Flight',
  HOTEL: 'Hotel',
  CAR_RENTAL: 'Car Rental',
  TRAIN: 'Train',
  ACTIVITY: 'Activity',
  OTHER: 'Other',
};

const DOCUMENT_LABELS: Record<DocumentCategory, string> = {
  PASSPORT: 'Passport',
  VISA: 'Visa',
  TICKET: 'Ticket',
  INSURANCE: 'Insurance',
  EMERGENCY: 'Emergency',
  OTHER: 'Other',
};

/** "2027-06-01T09:30" for <input type="datetime-local"> */
const toLocalInput = (value: string) => value.slice(0, 16);

export const BookingsAndDocsHub: React.FC<BookingsAndDocsHubProps> = ({ trip, readOnly = false }) => {
  const bookingsUrl = `/api/trips/${trip.id}/bookings`;
  const documentsUrl = `/api/trips/${trip.id}/documents`;

  const bookingsQuery = useSWR(bookingsUrl, (u: string) =>
    apiClient<{ bookings: TripBooking[] }>(u)
  );
  const documentsQuery = useSWR(documentsUrl, (u: string) =>
    apiClient<{ documents: TripDocument[] }>(u)
  );
  const bookings = bookingsQuery.data?.bookings ?? [];
  const documents = documentsQuery.data?.documents ?? [];

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Booking form (also used for editing)
  const [editingId, setEditingId] = useState<string | null>(null);
  // The booking's version when editing started, and a conflict if someone saved it first
  const [editingVersion, setEditingVersion] = useState<string | undefined>(undefined);
  const [conflict, setConflict] = useState<string | null>(null);
  const [bType, setBType] = useState<BookingType>('FLIGHT');
  const [bTitle, setBTitle] = useState('');
  const [bProvider, setBProvider] = useState('');
  const [bConfirm, setBConfirm] = useState('');
  const [bStart, setBStart] = useState('');
  const [bEnd, setBEnd] = useState('');
  const [bLocation, setBLocation] = useState('');
  const [rawImportText, setRawImportText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  /** Set after Auto-Fill: what was found, shown above the (editable) form until it is saved or cancelled */
  const [importPreview, setImportPreview] = useState<ParsedConfirmation['found'] | null>(null);

  // Document form
  const [docType, setDocType] = useState<DocumentCategory>('PASSPORT');
  const [docTitle, setDocTitle] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [docExpiry, setDocExpiry] = useState('');
  const docCanExpire = docType === 'PASSPORT' || docType === 'VISA';

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    setIsSaving(true);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setIsSaving(false);
    }
  };

  // Auto-Fill: the server reads the pasted text (rate limited, nothing stored or logged),
  // and the result only fills the form below. Nothing is saved until the user presses Save.
  const handleParseConfirmation = async () => {
    const text = rawImportText.trim();
    if (!text) return;
    setError(null);
    setIsParsing(true);
    try {
      const { parsed } = await apiClient<{ parsed: ParsedConfirmation }>(`${bookingsUrl}/parse`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setEditingId(null);
      setBType(parsed.type);
      setBTitle(parsed.title ?? '');
      setBProvider(parsed.provider ?? '');
      setBConfirm(parsed.confirmationNumber ?? '');
      setBStart(parsed.startDateTime ?? '');
      setBEnd(parsed.endDateTime ?? '');
      setBLocation(parsed.location ?? '');
      setImportPreview(parsed.found);
      setRawImportText(''); // the pasted email is not kept in the page either
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that text.');
    } finally {
      setIsParsing(false);
    }
  };

  const resetBookingForm = () => {
    setEditingId(null);
    setEditingVersion(undefined);
    setConflict(null);
    setBType('FLIGHT');
    setBTitle('');
    setBProvider('');
    setBConfirm('');
    setBStart('');
    setBEnd('');
    setBLocation('');
    setImportPreview(null);
  };

  const startEditing = (b: TripBooking) => {
    setEditingId(b.id);
    setEditingVersion(b.updatedAt);
    setConflict(null);
    setBType(b.type);
    setBTitle(b.title);
    setBProvider(b.provider ?? '');
    setBConfirm(b.confirmationNumber ?? '');
    setBStart(toLocalInput(b.startDateTime));
    setBEnd(b.endDateTime ? toLocalInput(b.endDateTime) : '');
    setImportPreview(null);
    setBLocation(b.location ?? '');
  };

  const handleSubmitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    submitBooking(false);
  };

  /** overwrite = "Overwrite with mine" after a conflict: no version check */
  const submitBooking = (overwrite: boolean) => {
    if (!bTitle.trim() || !bStart) return;
    setConflict(null);
    const payload = {
      type: bType,
      title: bTitle.trim(),
      provider: bProvider.trim() || undefined,
      confirmationNumber: bConfirm.trim() || undefined,
      startDateTime: bStart,
      endDateTime: bEnd || undefined,
      location: bLocation.trim() || undefined,
      ...(editingId && !overwrite && editingVersion ? { ifUpdatedAt: editingVersion } : {}),
    };
    run(async () => {
      try {
        await apiClient(editingId ? `${bookingsUrl}/${editingId}` : bookingsUrl, {
          method: editingId ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        });
      } catch (err) {
        if (isEditConflict(err)) {
          setConflict(err.message); // keep the form and everything typed
          await bookingsQuery.mutate(); // the list now shows their version
          return;
        }
        throw err;
      }
      resetBookingForm();
      await bookingsQuery.mutate();
    });
  };

  const handleDeleteBooking = (b: TripBooking) => {
    if (!window.confirm(`Delete booking "${b.title}"?`)) return;
    run(async () => {
      await apiClient(`${bookingsUrl}/${b.id}`, { method: 'DELETE' });
      if (editingId === b.id) resetBookingForm();
      await bookingsQuery.mutate();
    });
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docUrl.trim()) return;
    run(async () => {
      await apiClient(documentsUrl, {
        method: 'POST',
        body: JSON.stringify({
          category: docType,
          title: docTitle.trim(),
          fileUrl: docUrl.trim(),
          expiryDate: (docCanExpire && docExpiry) || undefined,
        }),
      });
      setDocTitle('');
      setDocUrl('');
      setDocExpiry('');
      await documentsQuery.mutate();
    });
  };

  const handleDeleteDocument = (d: TripDocument) => {
    if (!window.confirm(`Remove document "${d.title}"?`)) return;
    run(async () => {
      await apiClient(`${documentsUrl}/${d.id}`, { method: 'DELETE' });
      await documentsQuery.mutate();
    });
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
          <h2 className="font-serif text-lg font-semibold text-[#14243A]">
            Offline Access & Exports
          </h2>
          <p className="text-sm text-muted">
            Save a read-only copy on this device from the print page. Booking codes are never saved offline.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/trips/${trip.id}/print`}
            className="inline-flex items-center rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
          >
            Offline copy
          </Link>
          <button
            type="button"
            onClick={handleExportIcs}
            disabled={bookings.length === 0}
            className="rounded-lg bg-[#263F5B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#14243A] disabled:opacity-75"
          >
            Export Calendar (.ics)
          </button>
          <Link
            href={`/trips/${trip.id}/print`}
            className="inline-flex items-center rounded-lg border border-[#EAE5DA] bg-white px-3 py-1.5 text-xs font-medium text-[#252A31] hover:bg-[#F8F6F1]"
          >
            Print / Save PDF
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {!readOnly && (
      <>
      {/* Email / Text Confirmation Parser */}
      <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
        <h3 className="mb-2 text-sm font-semibold text-[#14243A]">
          Quick Import from Confirmation Email / Text
        </h3>
        <p className="mb-2 text-sm text-muted">
          Paste the email text. We suggest the details; you check them and press Save. The pasted text is not saved.
        </p>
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
            disabled={isParsing || !rawImportText.trim()}
            className="shrink-0 rounded-lg bg-[#14243A] px-4 py-2 text-sm font-medium text-white hover:bg-[#263F5B] disabled:opacity-75"
          >
            {isParsing ? 'Reading…' : 'Auto-Fill'}
          </button>
        </div>
      </div>

      {/* Add / Edit Booking */}
      <form
        onSubmit={handleSubmitBooking}
        className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm"
      >
        <h3 className="mb-3 text-base font-semibold text-[#14243A]">
          {editingId ? 'Edit Reservation' : 'Add Reservation'}
        </h3>
        {conflict && (
          <div className="mb-3">
            <EditConflictNotice
              message={conflict}
              busy={isSaving}
              onOverwrite={() => submitBooking(true)}
              onDiscard={resetBookingForm}
            />
          </div>
        )}
        {importPreview && (
          <div role="status" className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Imported from your pasted text. These are guesses: check every field, then press Save Booking.
            {importPreview.length === 0
              ? ' Nothing could be read, so fill the form in by hand.'
              : ` Found: ${importPreview.join(', ')}.`}
            {!importPreview.includes('startDateTime') && ' The start date and time still need filling in.'}
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select
            value={bType}
            onChange={(e) => setBType(e.target.value as BookingType)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
          >
            {(Object.keys(BOOKING_TYPE_LABELS) as BookingType[]).map((t) => (
              <option key={t} value={t}>
                {BOOKING_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Title (e.g. Indigo 6E-204)"
            value={bTitle}
            onChange={(e) => setBTitle(e.target.value)}
            maxLength={200}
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
            aria-label="Start date and time"
            title="Start"
          />
          <input
            type="datetime-local"
            aria-label="End date and time (optional)"
            title="End (optional)"
            value={bEnd}
            onChange={(e) => setBEnd(e.target.value)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Location / Terminal"
            value={bLocation}
            onChange={(e) => setBLocation(e.target.value)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
          />
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-[#14243A] px-4 py-2 text-sm font-medium text-white hover:bg-[#263F5B] disabled:opacity-75"
          >
            {editingId ? 'Save Changes' : 'Save Booking'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetBookingForm}
              className="rounded-lg border border-[#EAE5DA] px-4 py-2 text-sm font-medium text-[#252A31] hover:bg-[#F8F6F1]"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
      </>
      )}

      {/* Bookings & Documents Lists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-[#14243A]">
            Reservations ({bookings.length})
          </h3>
          {bookingsQuery.isLoading ? (
            <Spinner size="sm" label="Loading reservations..." />
          ) : bookingsQuery.error ? (
            <p className="text-sm text-red-600">{bookingsQuery.error.message}</p>
          ) : bookings.length === 0 ? (
            <p className="text-sm text-muted">No bookings added yet.</p>
          ) : (
            <ul className="space-y-3">
              {bookings.map((b) => (
                <li key={b.id} className="rounded-lg border border-[#EAE5DA] bg-[#F8F6F1] p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#14243A]">{b.title}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="rounded bg-[#EAE5DA] px-2 py-0.5 text-xs uppercase">
                        {BOOKING_TYPE_LABELS[b.type] ?? b.type}
                      </span>
                      {!readOnly && (<>
                      <button
                        type="button"
                        onClick={() => startEditing(b)}
                        aria-label={`Edit ${b.title}`}
                        className="p-1 text-muted hover:text-[#14243A]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBooking(b)}
                        aria-label={`Delete ${b.title}`}
                        className="p-1 text-muted hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      </>)}
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {formatDateTime(b.startDateTime)}
                    {b.provider ? ` • ${b.provider}` : ''}
                    {b.location ? ` • ${b.location}` : ''}
                  </p>
                  {b.confirmationNumber && (
                    <p className="mt-1 text-sm font-medium text-[#263F5B]">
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
          <form onSubmit={handleAddDocument} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[auto_1fr]">
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentCategory)}
              className="rounded-lg border border-[#EAE5DA] px-2.5 py-1.5 text-sm"
            >
              {(Object.keys(DOCUMENT_LABELS) as DocumentCategory[]).map((c) => (
                <option key={c} value={c}>
                  {DOCUMENT_LABELS[c]}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Document name"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              maxLength={200}
              className="rounded-lg border border-[#EAE5DA] px-3 py-1.5 text-sm"
              required
            />
            <input
              type="url"
              placeholder="Link to file (Drive, Dropbox, storage URL)"
              value={docUrl}
              onChange={(e) => setDocUrl(e.target.value)}
              className="rounded-lg border border-[#EAE5DA] px-3 py-1.5 text-sm sm:col-span-2"
              required
            />
            {docCanExpire && (
              <label className="text-sm text-muted sm:col-span-2">
                Expiry date (optional, so we can warn you)
                <input
                  type="date"
                  value={docExpiry}
                  onChange={(e) => setDocExpiry(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-[#EAE5DA] px-3 py-1.5 text-sm text-[#252A31]"
                />
              </label>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-[#14243A] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-75 sm:col-span-2"
            >
              Add Document
            </button>
          </form>
          <div className="mb-3">
            <DocumentExpiryWarnings trip={trip} />
          </div>
          {documentsQuery.isLoading ? (
            <Spinner size="sm" label="Loading documents..." />
          ) : documents.length === 0 ? (
            <p className="text-sm text-muted">No documents added yet.</p>
          ) : (
            <ul className="space-y-2">
              {documents.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-[#F8F6F1] px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <a
                      href={d.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[44px] items-center break-words font-medium text-[#14243A] hover:underline lg:min-h-0"
                    >
                      {d.title}
                    </a>
                    <p className="text-sm text-muted">
                      {DOCUMENT_LABELS[d.category] ?? d.category} • Added{' '}
                      {formatDisplayDate(d.createdAt)}
                      {d.expiryDate ? ` • Expires ${formatDisplayDate(d.expiryDate)}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDocument(d)}
                    aria-label={`Remove ${d.title}`}
                    className="p-1 text-muted hover:text-red-600 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
