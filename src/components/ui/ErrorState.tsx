import * as React from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from './Button'

interface ErrorStateProps {
  title?: string
  description?: string
  retry?: () => void
  className?: string
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'An error occurred while loading this content.',
  retry,
  className = '',
}: ErrorStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center py-16 px-6 text-center ${className}`}
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 shrink-0">
        <AlertCircle className="h-8 w-8 text-red-500" />
      </div>
      <h3 className="text-base font-semibold text-[#14243A]">{title}</h3>
      <p className="mt-1 text-sm text-muted max-w-xs">{description}</p>
      {retry && (
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={retry}
        >
          <RefreshCw className="h-4 w-4" />
          Try again
        </Button>
      )}
    </div>
  )
}
