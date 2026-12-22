'use client'

// ============================================================
// User Profile & Settings Page
// Route: /profile
// Owner: Dhanvi / Yaksh
// ============================================================

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  User,
  Mail,
  Coins,
  Bookmark,
  Trash2,
  Check,
  AlertCircle,
  Shield,
  MapPin,
  ExternalLink,
  Save,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useProfile } from '@/hooks/useProfile'
import { useSavedDestinations } from '@/hooks/useSavedDestinations'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Spinner } from '@/components/ui/Spinner'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { uploadAvatarFile } from '@/lib/api/uploads'
import type { SupportedCurrency } from '@/types'

const CURRENCIES: SupportedCurrency[] = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD']

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const { profile, isLoading: isLoadingProfile, update, deleteUserAccount, mutate: mutateProfile } = useProfile()
  const {
    savedDestinations,
    isLoading: isLoadingSaved,
    remove: removeSaved,
  } = useSavedDestinations()

  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [preferredCurrency, setPreferredCurrency] = useState<SupportedCurrency>('USD')
  const [avatarUrl, setAvatarUrl] = useState('')

  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '')
      setBio(profile.bio || '')
      setPreferredCurrency((profile.preferredCurrency as SupportedCurrency) || 'USD')
      setAvatarUrl(profile.avatarUrl || '')
    }
  }, [profile])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setError(null)
    setSaveSuccess(false)

    try {
      await update({
        fullName: fullName.trim() || undefined,
        bio: bio.trim() || undefined,
        preferredCurrency,
        avatarUrl: avatarUrl.trim() || undefined,
      })
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err: any) {
      setError(err.message || 'Failed to update profile')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true)
    try {
      await deleteUserAccount()
      await logout()
    } catch (err: any) {
      setError(err.message || 'Failed to delete account')
      setIsDeletingAccount(false)
    }
  }

  if (isLoadingProfile) {
    return (
      <div className="py-24 flex justify-center">
        <Spinner size="lg" label="Loading user profile..." />
      </div>
    )
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Account & Preferences</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your personal details, default travel currency, and saved destinations
        </p>
      </div>

      {/* Profile Form Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary-600 text-white font-black text-2xl flex items-center justify-center shadow-md overflow-hidden shrink-0">
              {avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={avatarUrl}
                  alt={fullName || 'Avatar'}
                  className="h-full w-full object-cover"
                />
              ) : (
                fullName ? fullName.charAt(0).toUpperCase() : user?.email?.charAt(0).toUpperCase() || 'U'
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {fullName || 'GlobeTrotter Member'}
              </h2>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>

          <ImageUpload
            shape="circle"
            label="Upload Avatar"
            hint="JPEG, PNG, WebP, or GIF (max 5 MB)"
            currentUrl={avatarUrl || null}
            onUpload={async (file) => {
              const result = await uploadAvatarFile(file)
              setAvatarUrl(result.url)
              setSaveSuccess(true)
              await mutateProfile()
              setTimeout(() => setSaveSuccess(false), 3000)
            }}
          />
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {saveSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Profile preferences updated successfully!</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Yaksh Patel"
            />

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Preferred Currency</label>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value as SupportedCurrency)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Textarea
            label="Bio / About Me"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell us a little bit about your travel style, favorite countries, or dream destinations..."
          />

          <Input
            label="Avatar Image URL (Optional)"
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://..."
          />

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <Button variant="primary" type="submit" isLoading={isSaving} className="font-bold">
              <Save className="h-4 w-4 mr-1.5" />
              <span>Save Preferences</span>
            </Button>
          </div>
        </form>
      </div>

      {/* Saved Destinations Management */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Bookmark className="h-5 w-5 text-amber-500" />
              <span>Bookmarked Destinations</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Cities saved from Discovery for your future trips</p>
          </div>
          <Link href="/discover">
            <Button size="sm" variant="secondary" className="text-xs font-semibold">
              <MapPin className="h-3.5 w-3.5 mr-1" />
              <span>Find More</span>
            </Button>
          </Link>
        </div>

        {isLoadingSaved ? (
          <div className="py-8 flex justify-center">
            <Spinner size="md" label="Loading saved destinations..." />
          </div>
        ) : savedDestinations.length === 0 ? (
          <div className="py-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-6">
            <MapPin className="h-8 w-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-800">No Saved Destinations</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Explore cities and click the bookmark icon on any city card to save it here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {savedDestinations.map((saved) => (
              <div
                key={saved.id}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-primary-200 transition-colors gap-3"
              >
                <Link
                  href={`/discover/${saved.city.id}`}
                  className="flex items-center gap-3 min-w-0 flex-1 group"
                >
                  {saved.city.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={saved.city.imageUrl}
                      alt={saved.city.name}
                      className="h-12 w-12 rounded-xl object-cover border border-slate-200 shrink-0 group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
                      <MapPin className="h-6 w-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 group-hover:text-primary-600 truncate">
                      {saved.city.name}
                    </h4>
                    <p className="text-xs text-slate-500 truncate">{saved.city.country}</p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => removeSaved(saved.city.id)}
                  className="text-slate-400 hover:text-red-600 p-2 rounded-lg transition-colors shrink-0"
                  title="Remove from saved"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Danger Zone: Account Deletion */}
      <div className="bg-red-50/60 rounded-3xl border border-red-200 p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-red-900 font-bold text-base">
          <Shield className="h-5 w-5 text-red-600" />
          <span>Danger Zone</span>
        </div>
        <p className="text-xs text-red-700 leading-relaxed max-w-xl">
          Permanently delete your GlobeTrotter account and all associated travel plans, day-by-day itineraries, and budget records. This action is irreversible.
        </p>
        <Button
          variant="danger"
          size="sm"
          onClick={() => setIsDeleteDialogOpen(true)}
          className="font-bold"
        >
          Delete Account
        </Button>
      </div>

      {/* Account Deletion Confirmation Modal */}
      <Modal
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        title="Confirm Account Deletion"
        description="Are you absolutely sure? All your trips, saved destinations, and personal travel records will be permanently erased."
        size="sm"
      >
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button
            variant="secondary"
            onClick={() => setIsDeleteDialogOpen(false)}
            disabled={isDeletingAccount}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleDeleteAccount}
            isLoading={isDeletingAccount}
          >
            Yes, Delete Account
          </Button>
        </div>
      </Modal>
    </main>
  )
}
