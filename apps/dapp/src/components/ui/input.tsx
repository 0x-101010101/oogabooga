import * as React from 'react'

import ObLoader from '@/components/ob-loader/ob-loader'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import Image from 'next/image'
import { useRef } from 'react'

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  isLoading?: boolean
  isSuccess?: boolean
  isError?: boolean
  icon?: React.ReactNode
  isClear?: boolean
  isSkeleton?: boolean
  endAdornment?: React.ReactNode
  endAdornmentContainerClasses?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      isLoading,
      isSuccess,
      isError,
      isClear,
      icon,
      isSkeleton,
      endAdornment,
      endAdornmentContainerClasses,
      ...props
    },
    ref,
  ) => {
    const inputRef = useRef<HTMLInputElement>(null)

    const handleClear = () => {
      if (inputRef.current) {
        inputRef.current.value = ''
        const event = new Event('input', { bubbles: true })
        inputRef.current.dispatchEvent(event)
      }
    }

    return (
      <div className="relative flex w-full">
        {icon && (
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
            {icon}
          </div>
        )}
        <input
          type={type}
          className={cn(
            `font-semibold text-input-bg-foreground flex h-12 w-full border  bg-input-bg px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50`,
            className,
            icon ? 'pl-8 ' : '',
            isSkeleton ? 'text-[#404040]' : '',
            isSkeleton && props.disabled ? 'text-[#333333]' : '',
          )}
          ref={(el) => {
            if (typeof ref === 'function') ref(el)
            else if (ref) ref.current = el
            // @ts-ignore
            inputRef.current = el
          }}
          {...props}
          autoComplete="off"
        />
        {isLoading && (
          <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
            <ObLoader />
          </div>
        )}
        {isSuccess && (
          <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
            <Image
              width={24}
              height={24}
              src="/icons/success.svg"
              alt="Success"
            />
          </div>
        )}
        {isError && (
          <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
            <Image width={24} height={24} src="/icons/error.svg" alt="Error" />
          </div>
        )}
        {isClear && (
          <div
            onClick={handleClear}
            className="bg-[#262626] absolute right-2 top-1/2 transform -translate-y-1/2  cursor-pointer"
          >
            <Image
              className="opacity-60 hover:opacity-100"
              width={24}
              height={24}
              src="/icons/close.svg"
              alt="Clear"
            />
          </div>
        )}

        {endAdornment && (
          <div
            className={
              endAdornmentContainerClasses
                ? `${endAdornmentContainerClasses}`
                : `absolute right-4 top-1/2 transform -translate-y-1/2`
            }
          >
            {endAdornment}
          </div>
        )}

        {isSkeleton && (
          <Skeleton className="absolute left-2 top-1/2 transform -translate-y-1/2 w-[140px] h-[20px] bg-[#515151]" />
        )}
      </div>
    )
  },
)
Input.displayName = 'Input'

export { Input }
