'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { User, Mail, Lock, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { AuthShell, GoogleIcon, AppleIcon } from '@/features/authentication/components/AuthShell'

// Needs the Apple provider set up in Supabase too
const APPLE_LOGIN = process.env.NEXT_PUBLIC_ENABLE_APPLE_LOGIN === 'true'

export default function SignupPage() {
  const router = useRouter()
  const { signup, loginWithOAuth } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [verificationSent, setVerificationSent] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState<'google' | 'apple' | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      const data = await signup({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      })

      if (data.session) {
        router.push('/dashboard')
      } else {
        setVerificationSent(true)
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not create account.'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setError(null)
    setOauthLoading(provider)
    try {
      await loginWithOAuth(provider, '/dashboard')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : `Could not sign up with ${provider}.`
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

  if (verificationSent) {
    return (
      <AuthShell
        title="Verify Your Email"
        subtitle="One final step before your journey begins."
      >
        <div className="rounded-xl bg-[#879786]/15 border border-[#879786]/30 p-5 text-center space-y-3">
          <div className="mx-auto h-11 w-11 rounded-full bg-white border border-[#EAE5DA] flex items-center justify-center text-sage-ink shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-[#14243A]">Verification link sent</p>
          <p className="text-sm text-muted leading-relaxed">
            We&apos;ve sent a confirmation email to <span className="font-semibold text-[#14243A]">{email}</span>. Click the link inside to activate your account.
          </p>
        </div>

        <Link href="/login" className="block">
          <Button variant="primary" size="lg" className="w-full font-semibold">
            Return to Sign In
          </Button>
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Begin Your Journey"
      subtitle="Create your Tripweave account to curate bespoke travel plans."
    >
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
          <span>{APPLE_LOGIN ? 'Google' : 'Sign up with Google'}</span>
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
          Or register with email
        </span>
        <div className="flex-grow border-t border-[#EAE5DA]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full Name"
          type="text"
          required
          autoComplete="name"
          placeholder="Elena Vance"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          leftIcon={<User className="h-4 w-4" />}
        />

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

        <Input
          label="Password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<Lock className="h-4 w-4" />}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isLoading}
          disabled={oauthLoading !== null}
          className="w-full font-semibold"
        >
          <span>Create Account</span>
          <ArrowRight className="h-4 w-4 text-[#C6A66B]" />
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-[#14243A] hover:text-[#263F5B] underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
