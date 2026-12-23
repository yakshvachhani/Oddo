'use client'

// ============================================================
// Feature 7: TripMembersPanel Component
// Manage trip collaborators & tokenized email invites.
// ============================================================

import React, { useState } from 'react'
import {
  Users,
  UserPlus,
  Crown,
  Trash2,
  Copy,
  Check,
  Mail,
  X,
  AlertCircle,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { useTripMembers } from '@/hooks/useTripMembers'
import type { TripMemberRole } from '@/types/collaboration'

interface TripMembersPanelProps {
  tripId: string
  isOpen: boolean
  onClose: () => void
  currentUserId?: string
}

export function TripMembersPanel({
  tripId,
  isOpen,
  onClose,
  currentUserId,
}: TripMembersPanelProps) {
  const {
    owner,
    members,
    pendingInvites,
    currentUserRole,
    isLoading,
    error,
    invite,
    updateRole,
    remove,
    revokeInvite,
  } = useTripMembers(tripId, isOpen)

  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Exclude<TripMemberRole, 'OWNER'>>('EDITOR')
  const [isInviting, setIsInviting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const isOwner = currentUserRole === 'OWNER'

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setLastInviteUrl(null)
    if (!email.trim()) {
      setFormError('Please enter an email address.')
      return
    }

    setIsInviting(true)
    try {
      const created = await invite(email.trim(), role)
      setEmail('')
      setLastInviteUrl(created.inviteUrl)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create invite.')
    } finally {
      setIsInviting(false)
    }
  }

  const copyLink = async (url: string, id: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Trip Collaborators"
      description="Invite friends to edit this itinerary together. Public share links remain view-only/copyable."
      size="lg"
    >
      <div className="space-y-5">
        {isLoading ? (
          <div className="py-10 flex justify-center">
            <Spinner size="md" label="Loading collaborators..." />
          </div>
        ) : error ? (
          <div className="p-3 text-xs bg-red-50 text-red-700 rounded-xl border border-red-200 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <>
            {/* Invite Form (Owner only) */}
            {isOwner && (
              <form
                onSubmit={handleInvite}
                className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <UserPlus className="h-4 w-4 text-primary-600" />
                  <span>Invite a Co-Traveler</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="friend@example.com"
                      required
                    />
                  </div>

                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Exclude<TripMemberRole, 'OWNER'>)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    aria-label="Member role"
                  >
                    <option value="EDITOR">Can Edit</option>
                    <option value="VIEWER">View Only</option>
                  </select>

                  <Button type="submit" size="sm" isLoading={isInviting} className="shrink-0 font-semibold">
                    Create Invite
                  </Button>
                </div>

                {formError && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {formError}
                  </p>
                )}

                {lastInviteUrl && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1.5">
                    <p className="text-[11px] font-semibold text-emerald-800">
                      Invite created! Share this link with your collaborator:
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={lastInviteUrl}
                        className="flex-1 text-[11px] font-mono bg-white border border-emerald-200 rounded px-2 py-1 text-slate-700"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => copyLink(lastInviteUrl, 'new')}
                        className="h-7 text-[11px] px-2.5"
                      >
                        {copiedId === 'new' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        {copiedId === 'new' ? 'Copied' : 'Copy'}
                      </Button>
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* Owner + Active Members */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                Members ({(owner ? 1 : 0) + members.length})
              </h4>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden">
                {owner && (
                  <div className="flex items-center justify-between p-3 gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {owner.avatarUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={owner.avatarUrl}
                          alt={owner.fullName || owner.email}
                          className="h-9 w-9 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-full bg-primary-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {(owner.fullName || owner.email).charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {owner.fullName || owner.email}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{owner.email}</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 shrink-0">
                      <Crown className="h-3 w-3" />
                      Owner
                    </span>
                  </div>
                )}

                {members.map((member) => {
                  const isSelf = currentUserId === member.userId
                  return (
                    <div key={member.id} className="flex items-center justify-between p-3 gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {member.user.avatarUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={member.user.avatarUrl}
                            alt={member.user.fullName || member.user.email}
                            className="h-9 w-9 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-full bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                            {(member.user.fullName || member.user.email).charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {member.user.fullName || member.user.email}
                            {isSelf && <span className="text-xs text-slate-400 font-normal"> (you)</span>}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{member.user.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isOwner ? (
                          <select
                            value={member.role}
                            onChange={(e) =>
                              updateRole(member.id, e.target.value as Exclude<TripMemberRole, 'OWNER'>)
                            }
                            className="text-xs rounded-lg border border-slate-300 px-2 py-1 bg-white text-slate-700"
                            aria-label={`Role for ${member.user.email}`}
                          >
                            <option value="EDITOR">Editor</option>
                            <option value="VIEWER">Viewer</option>
                          </select>
                        ) : (
                          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                            {member.role === 'EDITOR' ? 'Editor' : 'Viewer'}
                          </span>
                        )}

                        {(isOwner || isSelf) && (
                          <button
                            type="button"
                            onClick={() => remove(member.id)}
                            title={isSelf ? 'Leave trip' : 'Remove member'}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Pending Invites */}
            {pendingInvites.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  Pending Invites ({pendingInvites.length})
                </h4>

                <div className="space-y-2">
                  {pendingInvites.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">{inv.email}</p>
                        <p className="text-[11px] text-slate-500">
                          {inv.role === 'EDITOR' ? 'Can Edit' : 'View Only'} · Expires{' '}
                          {new Date(inv.expiresAt).toLocaleDateString()}
                        </p>
                      </div>

                      {isOwner && (
                        <div className="flex items-center gap-1 shrink-0">
                          {inv.inviteUrl && (
                            <button
                              type="button"
                              onClick={() => copyLink(inv.inviteUrl, inv.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-primary-600"
                              title="Copy invite link"
                            >
                              {copiedId === inv.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => revokeInvite(inv.id)}
                            className="p-1 text-slate-400 hover:text-red-600"
                            title="Revoke invite"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
