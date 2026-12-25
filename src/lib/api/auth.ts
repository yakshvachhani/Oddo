// ============================================================
// Auth API Service
// Owner: Yaksh
// ============================================================
// Supabase client-side authentication wrappers
// ============================================================

import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { clearAllOffline } from '@/lib/offline/offlineStore'
import type { SignUpInput, SignInInput } from '@/lib/validation/user.schema'

export type OAuthProvider = 'google' | 'apple'

export async function signUpUser(input: SignUpInput) {
  const supabase = createSupabaseBrowserClient()
  const emailRedirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined

  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo,
      data: {
        full_name: input.fullName,
      },
    },
  })

  if (error) throw error

  // Prevent duplicate account confusion: Supabase returns empty identities
  // when email confirmation is enabled and the email is already registered.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('An account with this email already exists. Please sign in instead.')
  }

  return data
}

export async function signInUser(input: SignInInput) {
  const supabase = createSupabaseBrowserClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  })

  if (error) throw error
  return data
}

export async function signInWithOAuthProvider(provider: OAuthProvider, next = '/dashboard') {
  const supabase = createSupabaseBrowserClient()
  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
      : undefined

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
    },
  })

  if (error) throw error
  return data
}

export async function signOutUser() {
  // Offline copies must not outlive the session, even if sign-out itself fails
  await clearAllOffline()
  const supabase = createSupabaseBrowserClient()
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function resetPasswordForEmail(email: string) {
  const supabase = createSupabaseBrowserClient()
  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}/auth/callback?next=${encodeURIComponent('/reset-password')}`
      : undefined

  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  })

  if (error) throw error
  return data
}

export async function updateUserPassword(newPassword: string) {
  const supabase = createSupabaseBrowserClient()
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  })

  if (error) throw error
  return data
}

export async function getCurrentSession() {
  const supabase = createSupabaseBrowserClient()
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session
}

export async function getCurrentUser() {
  const supabase = createSupabaseBrowserClient()
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  return data.user
}
