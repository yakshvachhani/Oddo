// ============================================================
// Admin Analytics Page
// Route: /admin
// Gate: Authenticated user with User.isAdmin === true
// ============================================================

import React from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ShieldAlert, ArrowLeft } from 'lucide-react'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { Navbar } from '@/components/layout/Navbar'
import { AdminDashboard } from '@/components/admin/AdminDashboard'
import { Button } from '@/components/ui/Button'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?redirectTo=/admin')
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { isAdmin: true },
  })

  if (!dbUser?.isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-black text-slate-900">Admin Access Required</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your account does not have administrator privileges to view platform analytics.
            </p>
            <div className="pt-2">
              <Link href="/dashboard">
                <Button variant="primary" size="md">
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Dashboard</span>
                </Button>
              </Link>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <div className="flex-1 w-full">
        <AdminDashboard />
      </div>
    </div>
  )
}
