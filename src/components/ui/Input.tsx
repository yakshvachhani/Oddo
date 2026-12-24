import * as React from 'react'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  leftIcon?: React.ReactNode
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, error, hint, leftIcon, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-semibold uppercase tracking-wider text-[#252A31]"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#77808C]">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`
              w-full rounded-lg border px-3.5 py-2.5 text-sm text-[#252A31]
              placeholder:text-[#77808C] focus:outline-none focus:ring-2
              focus:ring-[#263F5B]/25 focus:border-[#263F5B]
              disabled:cursor-not-allowed disabled:bg-[#F8F6F1] disabled:text-[#77808C]
              transition-colors
              ${error
                ? 'border-red-500 focus:ring-red-200'
                : 'border-[#EAE5DA] bg-white'
              }
              ${leftIcon ? 'pl-10' : ''}
              ${className}
            `}
            {...props}
          />
        </div>
        {error && (
          <p className="text-xs text-red-700">{error}</p>
        )}
        {hint && !error && (
          <p className="text-xs text-[#77808C]">{hint}</p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', label, error, hint, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-xs font-semibold uppercase tracking-wider text-[#252A31]">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={`
            w-full rounded-lg border px-3.5 py-2.5 text-sm text-[#252A31]
            placeholder:text-[#77808C] focus:outline-none focus:ring-2
            focus:ring-[#263F5B]/25 focus:border-[#263F5B] resize-none transition-colors
            ${error ? 'border-red-500 focus:ring-red-200' : 'border-[#EAE5DA] bg-white'}
            ${className}
          `}
          {...props}
        />
        {error && <p className="text-xs text-red-700">{error}</p>}
        {hint && !error && <p className="text-xs text-[#77808C]">{hint}</p>}
      </div>
    )
  }
)

Textarea.displayName = 'Textarea'
