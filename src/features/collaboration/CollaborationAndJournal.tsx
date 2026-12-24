'use client';

// ============================================================
// CollaborationAndJournal — persisted trip roster & travel journal
// Backed by /api/trips/[tripId]/members and /journal
// Public read-only links live in the trip header's "Share Trip".
// ============================================================

import React, { useState } from 'react';
import useSWR from 'swr';
import { Trash2 } from 'lucide-react';
import type { TripJournalEntry, TripRosterMember } from '@/types';
import { apiClient } from '@/lib/api/client';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/hooks/useAuth';
import { PlacePhotoUpload } from '@/features/places/components/PlacePhotoUpload';

interface CollaborationAndJournalProps {
  tripId: string;
  /** Number of itinerary days, used to bound the journal's day picker */
  daysCount: number;
  /** The caller's role on this trip; controls which actions are shown */
  role?: 'OWNER' | 'EDITOR' | 'VIEWER';
  /** Called after the caller leaves the trip */
  onLeft?: () => void;
}

type EditableRole = 'EDITOR' | 'VIEWER';

export const CollaborationAndJournal: React.FC<CollaborationAndJournalProps> = ({
  tripId,
  daysCount,
  role = 'OWNER',
  onLeft,
}) => {
  const isOwner = role === 'OWNER';
  const canEdit = role !== 'VIEWER';
  const { user } = useAuth();
  // One-time copyable invite link (shown after inviting / regenerating)
  const [inviteLink, setInviteLink] = useState<{ url: string; name: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const membersUrl = `/api/trips/${tripId}/members`;
  const journalUrl = `/api/trips/${tripId}/journal`;

  const membersQuery = useSWR(membersUrl, (u: string) =>
    apiClient<{ members: TripRosterMember[] }>(u)
  );
  const journalQuery = useSWR(journalUrl, (u: string) =>
    apiClient<{ entries: TripJournalEntry[] }>(u)
  );
  const members = membersQuery.data?.members ?? [];
  const entries = journalQuery.data?.entries ?? [];

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Invite form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<EditableRole>('EDITOR');

  // Journal form
  const maxDay = Math.max(1, daysCount);
  const [dayNum, setDayNum] = useState(1);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [entryLocation, setEntryLocation] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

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

  // Member routes return the refreshed roster, so write it straight into the cache
  const updateRoster = async (url: string, init: RequestInit) => {
    const result = await apiClient<{ members: TripRosterMember[] }>(url, init);
    await membersQuery.mutate(result, { revalidate: false });
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    run(async () => {
      const result = await apiClient<{
        members: TripRosterMember[];
        invite: { path: string; expiresAt: string };
      }>(membersUrl, {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail.trim(),
          name: inviteName.trim() || undefined,
          role: inviteRole,
        }),
      });
      await membersQuery.mutate({ members: result.members }, { revalidate: false });
      showInviteLink(result.invite, inviteName.trim() || inviteEmail.trim());
      setInviteEmail('');
      setInviteName('');
    });
  };

  const showInviteLink = (invite: { path: string; expiresAt: string }, name: string) => {
    setCopied(false);
    setInviteLink({ url: `${window.location.origin}${invite.path}`, name, expiresAt: invite.expiresAt });
  };

  const handleNewLink = (m: TripRosterMember) =>
    run(async () => {
      const result = await apiClient<{ invite: { path: string; expiresAt: string } }>(
        `${membersUrl}/${m.id}/invite`,
        { method: 'POST' }
      );
      showInviteLink(result.invite, m.name);
    });

  const handleCopyLink = async () => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink.url);
      setCopied(true);
    } catch {
      setError('Could not copy automatically. Select the link and copy it manually.');
    }
  };

  const handleLeave = () => {
    if (!window.confirm('Leave this trip? You will lose access to it.')) return;
    run(async () => {
      await apiClient(`${membersUrl}/me`, { method: 'DELETE' });
      onLeft?.();
    });
  };

  const handleRoleChange = (m: TripRosterMember, role: EditableRole) =>
    run(() =>
      updateRoster(`${membersUrl}/${m.id}`, { method: 'PATCH', body: JSON.stringify({ role }) })
    );

  const handleRemoveMember = (m: TripRosterMember) => {
    if (!window.confirm(`Remove ${m.name} from this trip? They lose access immediately; past expenses keep their name.`)) return;
    run(() => updateRoster(`${membersUrl}/${m.id}`, { method: 'DELETE' }));
  };

  const handleAddJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryTitle.trim() || !entryContent.trim()) return;
    run(async () => {
      await apiClient(journalUrl, {
        method: 'POST',
        body: JSON.stringify({
          dayNumber: Math.min(Math.max(1, dayNum), maxDay),
          title: entryTitle.trim(),
          content: entryContent.trim(),
          location: entryLocation.trim() || undefined,
          photoUrls: photoUrl.trim() ? [photoUrl.trim()] : [],
        }),
      });
      setEntryTitle('');
      setEntryContent('');
      setEntryLocation('');
      setPhotoUrl('');
      await journalQuery.mutate();
    });
  };

  const handleDeleteEntry = (entry: TripJournalEntry) => {
    if (!window.confirm(`Delete journal entry "${entry.title}"?`)) return;
    run(async () => {
      await apiClient(`${journalUrl}/${entry.id}`, { method: 'DELETE' });
      await journalQuery.mutate();
    });
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Trip Members */}
      <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-[#14243A]">Trip Members</h3>
        <p className="mb-3 text-xs text-[#77808C]">
          {isOwner
            ? 'Invite people with a link (no email is sent). They get access once they accept it while logged in with the invited email address. For a public read-only link, use “Share Trip” at the top of the page.'
            : `You are ${role === 'EDITOR' ? 'an editor' : 'a viewer'} on this trip.`}
        </p>
        {inviteLink && (
          <div className="mb-4 rounded-lg border border-[#C6A66B]/50 bg-[#C6A66B]/10 p-3 text-xs text-[#252A31]">
            <p className="font-semibold text-[#14243A]">Invite link for {inviteLink.name}</p>
            <p className="mb-2 text-[#77808C]">
              Send it to them yourself. It works once, only for the invited email, and expires on{' '}
              {new Date(inviteLink.expiresAt).toLocaleDateString()}. It won&apos;t be shown again.
            </p>
            <div className="flex gap-2">
              <input
                readOnly
                value={inviteLink.url}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Invite link"
                className="min-w-0 flex-1 rounded border border-[#EAE5DA] bg-white px-2 py-1"
              />
              <button type="button" onClick={handleCopyLink} className="rounded bg-[#14243A] px-3 py-1 font-medium text-white">
                {copied ? 'Copied' : 'Copy link'}
              </button>
              <button type="button" onClick={() => setInviteLink(null)} className="rounded border border-[#EAE5DA] bg-white px-2 py-1">
                Dismiss
              </button>
            </div>
          </div>
        )}
        {isOwner && (
        <form onSubmit={handleInvite} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1.5fr_auto_auto]">
          <input
            type="email"
            placeholder="Email address"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-1.5 text-sm"
            required
          />
          <input
            type="text"
            placeholder="Name (optional)"
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            maxLength={100}
            className="rounded-lg border border-[#EAE5DA] px-3 py-1.5 text-sm"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as EditableRole)}
            className="rounded-lg border border-[#EAE5DA] px-2.5 py-1.5 text-sm"
          >
            <option value="EDITOR">Editor</option>
            <option value="VIEWER">Viewer</option>
          </select>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-[#14243A] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
          >
            Create Invite
          </button>
        </form>
        )}
        {membersQuery.isLoading ? (
          <Spinner size="sm" label="Loading members..." />
        ) : (
          <ul className="space-y-2">
            {members.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#F8F6F1] px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[#14243A] truncate">{m.name}</p>
                  <p className="text-xs text-[#77808C] truncate">{m.email}</p>
                </div>
                {m.role === 'OWNER' ? (
                  <span className="rounded bg-[#14243A] px-2 py-1 text-xs font-medium text-white">
                    Owner
                  </span>
                ) : (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {m.status === 'PENDING' && (
                      <span className="rounded bg-[#C6A66B]/20 px-2 py-1 text-xs font-medium text-[#8A6D2F]">
                        Pending
                      </span>
                    )}
                    {isOwner ? (
                      <>
                        <select
                          value={m.role}
                          onChange={(e) => handleRoleChange(m, e.target.value as EditableRole)}
                          disabled={isSaving}
                          aria-label={`Role for ${m.name}`}
                          className="rounded border border-[#EAE5DA] bg-white px-2 py-1 text-xs"
                        >
                          <option value="EDITOR">Editor</option>
                          <option value="VIEWER">Viewer</option>
                        </select>
                        {m.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => handleNewLink(m)}
                            disabled={isSaving}
                            className="rounded border border-[#EAE5DA] bg-white px-2 py-1 text-xs"
                          >
                            New invite link
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m)}
                          aria-label={`Remove ${m.name}`}
                          className="p-1 text-[#77808C] hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <span className="rounded bg-[#EAE5DA] px-2 py-1 text-xs">
                        {m.role === 'EDITOR' ? 'Editor' : 'Viewer'}
                      </span>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {!isOwner && (
          <button
            type="button"
            onClick={handleLeave}
            disabled={isSaving}
            className="mt-3 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            Leave this trip
          </button>
        )}
      </div>

      {/* Trip photos: every member can view; editors and the owner can upload */}
      <PlacePhotoUpload tripId={tripId} canUpload={canEdit} isOwner={isOwner} />

      {/* Travel Journal & Shared Photo Book */}
      <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-base font-semibold text-[#14243A]">
          Travel Journal & Photo Book
        </h3>
        {canEdit && (
        <form onSubmit={handleAddJournal} className="mb-6 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select
              value={dayNum}
              onChange={(e) => setDayNum(Number(e.target.value))}
              aria-label="Day"
              className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
            >
              {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  Day {d}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Journal title (e.g. Sunset at the Pier)"
              value={entryTitle}
              onChange={(e) => setEntryTitle(e.target.value)}
              maxLength={200}
              className="sm:col-span-3 rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
              required
            />
            <input
              type="text"
              placeholder="Location (optional)"
              value={entryLocation}
              onChange={(e) => setEntryLocation(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
            />
            <input
              type="url"
              placeholder="Photo URL (optional)"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
            />
          </div>
          <textarea
            rows={3}
            placeholder="Write your daily highlights and memories..."
            value={entryContent}
            onChange={(e) => setEntryContent(e.target.value)}
            className="w-full rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
            required
          />
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-[#14243A] px-4 py-2 text-sm font-medium text-white hover:bg-[#263F5B] disabled:opacity-60"
          >
            Post Journal Entry
          </button>
        </form>
        )}

        {journalQuery.isLoading ? (
          <Spinner size="sm" label="Loading journal..." />
        ) : entries.length === 0 ? (
          <p className="text-sm text-[#77808C]">No journal entries yet. Start capturing memories!</p>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => (
              <div key={entry.id} className="rounded-lg border border-[#EAE5DA] bg-[#F8F6F1] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold text-[#14243A]">
                    Day {entry.dayNumber}: {entry.title}
                  </h4>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-[#77808C]">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </span>
                    {canEdit && (isOwner || entry.userId === user?.id) && (<button
                      type="button"
                      onClick={() => handleDeleteEntry(entry)}
                      aria-label={`Delete ${entry.title}`}
                      className="p-1 text-[#77808C] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>)}
                  </div>
                </div>
                {entry.location && <p className="text-xs text-[#77808C]">{entry.location}</p>}
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#252A31]">{entry.content}</p>
                {entry.photoUrls.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {entry.photoUrls.map((url, idx) => (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        key={idx}
                        src={url}
                        alt={entry.title}
                        className="h-24 w-32 rounded-lg object-cover"
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
