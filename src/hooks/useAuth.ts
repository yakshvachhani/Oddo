'use client'

// ============================================================
// useAuth Hook
// Owner: Dhanvi / Yaksh
// ============================================================

import { mutate } from 'swr'
import { useEffect, useState, useCallback } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import {
  signInUser,
  signUpUser,
  signOutUser,
  signInWithOAuthProvider,
  resetPasswordForEmail,
  updateUserPassword,
  type OAuthProvider,
} from '@/lib/api/auth'
import type { SignUpInput, SignInInput } from '@/lib/validation/user.schema'
import { useRouter } from 'next/navigation'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const supabase = createSupabaseBrowserClient()

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      setIsLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      setIsLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const login = useCallback(
    async (input: SignInInput) => {
      const data = await signInUser(input)
      router.refresh()
      return data
    },
    [router]
  )

  const signup = useCallback(
    async (input: SignUpInput) => {
      const data = await signUpUser(input)
      router.refresh()
      return data
    },
    [router]
  )

  const loginWithOAuth = useCallback(
    async (provider: OAuthProvider, next = '/dashboard') => {
      return signInWithOAuthProvider(provider, next)
    },
    []
  )

  const logout = useCallback(async () => {
    await signOutUser()
    setUser(null)
    setSession(null)
    // The next person on this device must not see cached documents or booking codes
    await mutate(() => true, undefined, { revalidate: false })
    router.push('/login')
    router.refresh()
  }, [router])

  const forgotPassword = useCallback(async (email: string) => {
    return resetPasswordForEmail(email)
  }, [])

  const updatePassword = useCallback(async (newPassword: string) => {
    return updateUserPassword(newPassword)
  }, [])

  return {
    user,
    session,
    isAuthenticated: !!user,
    isLoading,
    login,
    signup,
    loginWithOAuth,
    logout,
    forgotPassword,
    updatePassword,
  }
}
