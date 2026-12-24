import * as React from 'react'
import { Navbar } from '@/components/layout/Navbar'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#F8F6F1] text-[#252A31] flex flex-col">
      <Navbar />
      <div className="flex-1 w-full">{children}</div>
    </div>
  )
}
