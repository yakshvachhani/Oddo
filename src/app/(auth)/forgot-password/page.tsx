'use client'

// ============================================================
// Forgot Password Page
// Route: /forgot-password
// Owner: Dhanvi / Yaksh
// ============================================================

import React, { useState } from 'react'
import Link from 'next/link'
import { Compass, AlertCircle, ArrowLeft, Mail, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { forgotPasswordSchema } from '@/lib/validation/user.schema'

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth()

  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setServerError(null)

    const result = forgotPasswordSchema.safeParse({ email: email.trim() })
    if (!result.success) {
      setError(result.error.errors[0]?.message || 'Please enter a valid email')
      return
    }

    setIsLoading(true)

    try {
      await forgotPassword(email.trim())
      setIsSuccess(true)
    } catch (err: any) {
      setServerError(err.message || 'Failed to send reset link. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <Link href="/" className="inline-flex items-center gap-2.5 font-black text-2xl text-primary-600">
          <div className="h-10 w-10 rounded-2xl bg-primary-600 text-white flex items-center justify-center shadow-md">
            <Compass className="h-6 w-6" />
          </div>
          <span>GlobeTrotter</span>
        </Link>
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">
          Reset your password
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Enter your account email to receive a password recovery link
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-slate-200 shadow-xl space-y-6">
          {isSuccess ? (
            <div className="text-center space-y-4 py-4">
              <div className="h-14 w-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Check your inbox</h3>
              <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                We sent a password recovery link to <span className="font-bold text-slate-700">{email}</span>.
              </p>
              <div className="pt-2">
                <Link href="/login">
                  <Button variant="secondary" className="w-full text-xs font-bold">
                    Return to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {serverError && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
              )}

              <Input
                label="Registered Email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={error || undefined}
                leftIcon={<Mail className="h-4 w-4" />}
                required
              />

              <Button
                type="submit"
                variant="primary"
                isLoading={isLoading}
                className="w-full font-bold h-11 shadow-md shadow-primary-500/20"
              >
                Send Password Reset Link
              </Button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-100 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
