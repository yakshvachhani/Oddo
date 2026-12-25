import * as React from 'react'
import { Navbar } from '@/components/layout/Navbar'
import { OfflineSync } from '@/components/offline/OfflineSync'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#F8F6F1] print:bg-white text-[#252A31] flex flex-col">
      <OfflineSync />
      <div className="print:hidden">
        <Navbar />
      </div>
      <div className="flex-1 w-full">{children}</div>
    </div>
  )
}
