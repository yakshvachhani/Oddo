import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { twMerge } from 'tailwind-merge'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#263F5B] focus:ring-offset-2 focus:ring-offset-[#F8F6F1] disabled:pointer-events-none disabled:border-transparent disabled:bg-[#E4DED1] disabled:text-ink disabled:shadow-none',
  {
    variants: {
      variant: {
        primary:
          'bg-[#14243A] text-white hover:bg-[#263F5B] active:bg-[#0E1A2A] shadow-sm',
        secondary:
          'bg-white text-[#252A31] border border-[#EAE5DA] hover:bg-[#F8F6F1] hover:border-[#D4CBB8] active:bg-[#F1EDE4]',
        accent:
          'bg-[#C6A66B] text-[#14243A] hover:bg-[#B89658] active:bg-[#A8894F] font-semibold shadow-sm',
        ghost:
          'text-[#252A31] hover:bg-[#F1EDE4] hover:text-[#14243A]',
        danger:
          'bg-red-700 text-white hover:bg-red-800 active:bg-red-900',
        link:
          'text-[#263F5B] underline-offset-4 hover:underline hover:text-[#14243A] p-0 h-auto disabled:bg-transparent',
      },
      size: {
        sm:  'h-8  px-3 text-xs tracking-wide',
        md:  'h-10 px-4 text-sm',
        lg:  'h-12 px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant, size, isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        // twMerge: a colour or size passed in replaces the variant's instead of fighting it
        className={twMerge(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {isLoading && (
          <svg
            className="h-4 w-4 animate-spin"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        )}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
