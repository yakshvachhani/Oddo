'use client';

import React, { useState } from 'react';
import { JournalEntry, Trip, TripMember, TripMemberRole } from '@/types/trip';

interface CollaborationAndJournalProps {
  trip: Trip;
  initialJournal?: JournalEntry[];
}

export const CollaborationAndJournal: React.FC<CollaborationAndJournalProps> = ({
  trip,
  initialJournal = [],
}) => {
  const [members, setMembers] = useState<TripMember[]>(trip.members);
  const [isPublic, setIsPublic] = useState<boolean>(trip.isPublic);
  const [copiedLink, setCopiedLink] = useState(false);

  // Invite form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TripMemberRole>('editor');

  // Journal form
  const [entries, setEntries] = useState<JournalEntry[]>(initialJournal);
  const [dayNum, setDayNum] = useState(1);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  const shareUrl = `https://tripplanner.app/share/${trip.publicShareId || trip.id}`;

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const namePart = inviteEmail.split('@')[0] || 'Guest';
    const newMember: TripMember = {
      id: `mem-${Date.now()}`,
      name: namePart,
      email: inviteEmail.trim(),
      role: inviteRole,
    };
    setMembers((prev) => [...prev, newMember]);
    setInviteEmail('');
  };

  const handleRoleChange = (id: string, role: TripMemberRole) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role } : m)));
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleAddJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryTitle.trim() || !entryContent.trim()) return;
    const next: JournalEntry = {
      id: `jrn-${Date.now()}`,
      tripId: trip.id,
      dayNumber: dayNum,
      date: new Date().toISOString().split('T')[0],
      title: entryTitle.trim(),
      content: entryContent.trim(),
      photoUrls: photoUrl.trim() ? [photoUrl.trim()] : [],
      authorMemberId: members[0]?.id ?? 'owner',
      createdAt: new Date().toISOString(),
    };
    setEntries((prev) => [next, ...prev]);
    setEntryTitle('');
    setEntryContent('');
    setPhotoUrl('');
  };

  return (
    <div className="space-y-6">
      {/* Group Collaboration & Public Link */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-[#14243A]">
            Trip Members & Permissions
          </h3>
          <form onSubmit={handleInvite} className="mb-4 flex flex-wrap gap-2">
            <input
              type="email"
              placeholder="Invite by email..."
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="flex-1 rounded-lg border border-[#EAE5DA] px-3 py-1.5 text-sm"
              required
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as TripMemberRole)}
              className="rounded-lg border border-[#EAE5DA] px-2.5 py-1.5 text-sm capitalize"
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
            <button
              type="submit"
              className="rounded-lg bg-[#14243A] px-3 py-1.5 text-sm font-medium text-white"
            >
              Invite
            </button>
          </form>
          <ul className="space-y-2">
            {members.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between rounded-lg bg-[#F8F6F1] px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium text-[#14243A]">{m.name}</p>
                  <p className="text-xs text-[#77808C]">{m.email}</p>
                </div>
                <select
                  value={m.role}
                  onChange={(e) =>
                    handleRoleChange(m.id, e.target.value as TripMemberRole)
                  }
                  disabled={m.role === 'owner'}
                  className="rounded border border-[#EAE5DA] bg-white px-2 py-1 text-xs capitalize disabled:opacity-60"
                >
                  <option value="owner">Owner</option>
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                </select>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-[#14243A]">
            Public Shareable Link
          </h3>
          <label className="flex items-center gap-2 text-sm text-[#252A31]">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded border-[#EAE5DA]"
            />
            Allow anyone with the link to view this trip (Read-Only)
          </label>
          {isPublic && (
            <div className="mt-4 flex gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="w-full rounded-lg border border-[#EAE5DA] bg-[#F8F6F1] px-3 py-1.5 text-xs text-[#77808C]"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="shrink-0 rounded-lg bg-[#263F5B] px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
              >
                {copiedLink ? 'Copied!' : 'Copy Link'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Travel Journal & Shared Photo Book */}
      <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-base font-semibold text-[#14243A]">
          Travel Journal & Shared Photo Book
        </h3>
        <form onSubmit={handleAddJournal} className="mb-6 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="number"
              min={1}
              value={dayNum}
              onChange={(e) => setDayNum(Number(e.target.value) || 1)}
              className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
              placeholder="Day #"
            />
            <input
              type="text"
              placeholder="Journal title (e.g. Sunset at the Pier)"
              value={entryTitle}
              onChange={(e) => setEntryTitle(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
              required
            />
            <input
              type="url"
              placeholder="Photo URL (optional)"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Write your daily highlights and memories..."
            value={entryContent}
            onChange={(e) => setEntryContent(e.target.value)}
            className="w-full rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
            required
          />
          <button
            type="submit"
            className="rounded-lg bg-[#14243A] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Post Journal Entry
          </button>
        </form>

        {entries.length === 0 ? (
          <p className="text-sm text-[#77808C]">No journal entries yet. Start capturing memories!</p>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-lg border border-[#EAE5DA] bg-[#F8F6F1] p-4"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-[#14243A]">
                    Day {entry.dayNumber}: {entry.title}
                  </h4>
                  <span className="text-xs text-[#77808C]">{entry.date}</span>
                </div>
                <p className="mt-1.5 text-sm text-[#252A31]">{entry.content}</p>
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
