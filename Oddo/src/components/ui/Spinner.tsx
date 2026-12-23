interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  label?: string
}

const SIZE_CLASSES = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-2',
  lg: 'h-12 w-12 border-4',
}

export function Spinner({ size = 'md', className = '', label = 'Loading...' }: SpinnerProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div
        className={`
          ${SIZE_CLASSES[size]}
          animate-spin rounded-full
          border-slate-200 border-t-primary-600
        `}
        role="status"
        aria-label={label}
      />
      {size === 'lg' && (
        <p className="text-sm text-slate-500">{label}</p>
      )}
    </div>
  )
}

/** Full-page centered spinner */
export function PageSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex h-64 items-center justify-center">
      <Spinner size="lg" label={label} />
    </div>
  )
}
