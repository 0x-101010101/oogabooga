import { hyperEvm } from '@oogabooga/core'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'
import { twMerge } from 'tailwind-merge'
import ObLoader from '@/components/ob-loader/ob-loader'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'cursor-pointer inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: twMerge(
          'border-t border-primary-foreground bg-primary text-primary-foreground hover:bg-primary-foreground! text-semibold text-base px-3 lg:px-6 round-lg text-accent-foreground',
          DEFAULT_CHAIN_ID === hyperEvm.id ? 'text-black!' : '',
        ),
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline:
          'border border-mainblack-foreground! border-input bg-transparent hover:border-primary! px-3',
        secondary:
          'bg-[#404040] text-white hover:bg-secondary/80 px-3 hover:bg-[#404040]/80',
        ghost:
          'rounded-md bg-[#262626] hover:bg-[#404040] text-white font-normal',
        link: 'text-primary underline-offset-4 hover:underline hover:bg-transparent',
      },
      size: {
        default: 'h-[46px] py-4 rounded-lg',
        xs: 'h-[32px] rounded-md px-2 min-w-[32px]',
        sm: 'h-[40px] rounded-lg px-2 min-w-[40px]',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  isLoading?: boolean
  loaderSize?: number
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      loaderSize,
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'button'

    return (
      <Comp
        className={cn(
          buttonVariants({ variant, size, className }),
          isLoading && 'opacity-50',
          props.disabled
            ? 'cursor-not-allowed! pointer-events-auto! hover:bg-primary'
            : 'cursor-pointer',
        )}
        disabled={isLoading}
        ref={ref}
        {...props}
      >
        {isLoading ? <ObLoader size={loaderSize} /> : props.children}
      </Comp>
    )
  },
)
Button.displayName = 'Button'

export { Button, buttonVariants }
