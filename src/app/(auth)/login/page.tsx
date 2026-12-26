'use client'

import React, { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Mail, Lock, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { safeRedirectPath } from '@/lib/utils/redirect'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { AuthShell, GoogleIcon, AppleIcon } from '@/features/authentication/components/AuthShell'

// Needs the Apple provider set up in Supabase too
const APPLE_LOGIN = process.env.NEXT_PUBLIC_ENABLE_APPLE_LOGIN === 'true'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { login, loginWithOAuth } = useAuth()

  const redirectTo = safeRedirectPath(searchParams?.get('redirectTo') ?? null)
  const callbackError = searchParams?.get('error')
  const resetSuccess = searchParams?.get('reset') === 'success'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(
    callbackError === 'auth_cancelled'
      ? 'Sign-in was cancelled. Please try again.'
      : callbackError === 'auth_callback_failed'
        ? 'Authentication could not be completed. Please try again.'
        : null
  )
  const [isLoading, setIsLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState<'google' | 'apple' | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      await login({ email: email.trim(), password })
      router.push(redirectTo)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid email or password.'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setError(null)
    setOauthLoading(provider)
    try {
      await loginWithOAuth(provider, redirectTo)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : `Could not sign in with ${provider}.`
      setError(message)
      setOauthLoading(null)
    }
  }

  // "Back" from Google can restore this page as it was, with the button still spinning
  useEffect(() => {
    if (!oauthLoading) return
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return
      setOauthLoading(null)
      setError('Sign-in was cancelled. Please try again.')
    }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [oauthLoading])

  return (
    <AuthShell
      title="Welcome Back"
      subtitle="Sign in to access your itineraries, budgets, and travel notes."
    >
      {resetSuccess && (
        <div className="flex items-start gap-2.5 rounded-lg bg-[#879786]/15 border border-[#879786]/30 p-3 text-xs text-[#4D5D4C]">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>Your password has been updated. Please sign in with your new credentials.</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* OAuth Providers */}
      <div className={`grid gap-3 ${APPLE_LOGIN ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <Button
          type="button"
          variant="secondary"
          onClick={() => handleOAuth('google')}
          isLoading={oauthLoading === 'google'}
          disabled={isLoading || oauthLoading !== null}
          className="w-full font-medium"
        >
          {oauthLoading !== 'google' && <GoogleIcon />}
          <span>{APPLE_LOGIN ? 'Google' : 'Sign in with Google'}</span>
        </Button>

        {APPLE_LOGIN && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => handleOAuth('apple')}
            isLoading={oauthLoading === 'apple'}
            disabled={isLoading || oauthLoading !== null}
            className="w-full font-medium"
          >
            {oauthLoading !== 'apple' && <AppleIcon />}
            <span>Apple</span>
          </Button>
        )}
      </div>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#EAE5DA]" />
        <span className="shrink mx-3 text-xs uppercase tracking-wider text-muted font-medium">
          Or continue with email
        </span>
        <div className="flex-grow border-t border-[#EAE5DA]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email Address"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail className="h-4 w-4" />}
        />

        <div className="space-y-1.5">
          <Input
            label="Password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock className="h-4 w-4" />}
          />
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="inline-flex items-center text-xs font-medium text-[#263F5B] hover:text-[#14243A] transition-colors"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isLoading}
          disabled={oauthLoading !== null}
          className="w-full font-semibold"
        >
          <span>Sign In</span>
          <ArrowRight className="h-4 w-4 text-[#C6A66B]" />
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        New to Tripweave?{' '}
        <Link href="/signup" className="font-semibold text-[#14243A] hover:text-[#263F5B] underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F6F1]" />}>
      <LoginForm />
    </Suspense>
  )
}
