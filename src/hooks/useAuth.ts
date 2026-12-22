'use client'

// ============================================================
// useAuth Hook
// Owner: Dhanvi / Yaksh
// ============================================================

import { useEffect, useState, useCallback } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import {
  signInUser,
  signUpUser,
  signOutUser,
  resetPasswordForEmail,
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

    // Get current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      setIsLoading(false)
    })

    // Listen for auth state changes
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

  const logout = useCallback(async () => {
    await signOutUser()
    setUser(null)
    setSession(null)
    router.push('/login')
    router.refresh()
  }, [router])

  const forgotPassword = useCallback(async (email: string) => {
    return resetPasswordForEmail(email)
  }, [])

  return {
    user,
    session,
    isAuthenticated: !!user,
    isLoading,
    login,
    signup,
    logout,
    forgotPassword,
  }
}
