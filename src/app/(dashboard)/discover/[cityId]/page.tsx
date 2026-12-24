'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, Compass } from 'lucide-react'
import { useCityDetail } from '@/hooks/useCities'
import { CityDetail } from '@/features/destinations/components/CityDetail'
import { PageSpinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/ErrorState'
import { Button } from '@/components/ui/Button'

export default function CityDetailPage() {
  const params = useParams()
  const cityId = params?.cityId as string

  const { city, isLoading, error, mutate } = useCityDetail(cityId)

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <PageSpinner label="Loading city details and activities..." />
      </div>
    )
  }

  if (error || !city) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <ErrorState
          title="City Not Found"
          description={error?.message || 'The requested city could not be located in our database.'}
          retry={() => mutate()}
        />
        <div className="mt-4 flex justify-center">
          <Link href="/discover">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to City Discovery
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <CityDetail city={city} />
    </div>
  )
}
