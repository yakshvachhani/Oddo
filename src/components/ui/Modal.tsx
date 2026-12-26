'use client'

import * as React from 'react'
import { X } from 'lucide-react'
import { Button } from './Button'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  description?: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

const SIZE_CLASSES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  size = 'md',
}: ModalProps) {
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  React.useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  // iPhones lay the keyboard over the page without resizing it. Keep the dialog inside
  // the part that is still visible, so its Save button is never underneath.
  const overlayRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const visible = window.visualViewport
    if (!isOpen || !visible) return
    const fit = () => {
      const overlay = overlayRef.current
      if (!overlay || visible.scale > 1.01) return // the user pinch-zoomed: leave it alone
      overlay.style.top = `${visible.offsetTop}px`
      overlay.style.height = `${visible.height}px`
    }
    fit()
    visible.addEventListener('resize', fit)
    visible.addEventListener('scroll', fit)
    return () => {
      visible.removeEventListener('resize', fit)
      visible.removeEventListener('scroll', fit)
    }
  }, [isOpen])

  if (!isOpen) return null

  // Phones: a sheet from the bottom edge. Larger screens: a centred dialog.
  // !m-0: a parent with space-y would otherwise push the whole overlay down.
  return (
    <div ref={overlayRef} className="!m-0 fixed inset-x-0 top-0 z-50 flex h-dvh items-end justify-center sm:items-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#14243A]/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      {/* Panel */}
      <div
        className={`
          relative z-10 w-full ${SIZE_CLASSES[size]} sm:mx-4
          rounded-t-2xl sm:rounded-2xl bg-white border border-[#EAE5DA] shadow-2xl
          max-h-[94%] sm:max-h-[90%] flex flex-col
        `}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
      >
        {/* Header */}
        {(title || description) && (
          <div className="flex items-start justify-between gap-4 p-4 sm:p-6 sm:pb-4 border-b border-[#EAE5DA]">
            <div>
              {title && (
                <h2 id="modal-title" className="font-serif text-lg font-semibold text-[#14243A]">
                  {title}
                </h2>
              )}
              {description && (
                <p className="mt-1 text-sm text-muted">{description}</p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close modal"
              className="shrink-0 -mt-1 -mr-1"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">{children}</div>
      </div>
    </div>
  )
}

/** Cancel / Save row that stays at the bottom of the dialog while the form scrolls. */
export function ModalActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 flex items-center justify-end gap-3 border-t border-[#EAE5DA] bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:px-6 sm:pb-6 [&>*]:flex-1 sm:[&>*]:flex-none">
      {children}
    </div>
  )
}
