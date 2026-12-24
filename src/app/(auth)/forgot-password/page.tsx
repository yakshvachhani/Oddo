'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { Mail, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { AuthShell } from '@/features/authentication/components/AuthShell'

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSent, setIsSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      await forgotPassword(email.trim())
      setIsSent(true)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not send reset email.'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthShell
      title="Reset Password"
      subtitle="Enter your email address and we will send you a secure recovery link."
    >
      {isSent ? (
        <div className="space-y-5">
          <div className="rounded-xl bg-[#879786]/15 border border-[#879786]/30 p-5 text-center space-y-2.5">
            <div className="mx-auto h-10 w-10 rounded-full bg-white border border-[#EAE5DA] flex items-center justify-center text-[#6D7D6C]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[#14243A]">Recovery email sent</p>
            <p className="text-xs text-[#77808C] leading-relaxed">
              Check <span className="font-semibold text-[#14243A]">{email}</span> for a link to reset your password.
            </p>
          </div>

          <Link href="/login" className="block">
            <Button variant="primary" size="lg" className="w-full font-semibold">
              Back to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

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

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isLoading}
            className="w-full font-semibold"
          >
            Send Reset Link
          </Button>

          <div className="pt-2 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#77808C] hover:text-[#14243A] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </form>
      )}
    </AuthShell>
  )
}
