// ============================================================
// Auth API Service
// Owner: Yaksh
// ============================================================
// Supabase client-side authentication wrappers
// ============================================================

import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import type { SignUpInput, SignInInput } from '@/lib/validation/user.schema'

export async function signUpUser(input: SignUpInput) {
  const supabase = createSupabaseBrowserClient()
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
      },
    },
  })

  if (error) throw error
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

export async function signOutUser() {
  const supabase = createSupabaseBrowserClient()
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function resetPasswordForEmail(email: string) {
  const supabase = createSupabaseBrowserClient()
  const redirectTo = `${window.location.origin}/login?reset=success`
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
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
