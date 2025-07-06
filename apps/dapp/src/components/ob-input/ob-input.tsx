import { type ReactNode, useState } from 'react'
import type { ControllerRenderProps, FieldValues, Path } from 'react-hook-form'
import { Input, type InputProps } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { handleAmountInputChange } from '@/lib/utils'

type ObInputProps<T extends FieldValues> = {
  errorMessage?: string
  disabled?: boolean
  field: ControllerRenderProps<T, Path<T>>
  label?: string
  endAdornment?: ReactNode
  containerClassName?: string
  type?: 'text' | 'number'
  placeholder?: string
  inputClassName?: string
  maxDecimals?: number
  allowDecimals?: boolean
  maxAmount?: number
}

const ObInput = <T extends FieldValues>({
  field,
  disabled,
  errorMessage,
  label,
  endAdornment,
  containerClassName,
  type = 'number',
  placeholder = '',
  inputClassName = '',
  maxDecimals = 6,
  allowDecimals = true,
  maxAmount,
}: InputProps & ObInputProps<T>) => {
  const [isFocused, setIsFocused] = useState(false)

  return (
    <div className={`flex flex-col ${containerClassName}`}>
      {label && (
        <Label className="text-[10px] font-normal text-mainblack-foreground mb-1">
          <p>{label}</p>
        </Label>
      )}
      <Input
        {...field}
        name={field.name as string}
        onChange={
          type === 'number'
            ? (e) =>
                handleAmountInputChange(
                  e,
                  field.onChange,
                  maxDecimals,
                  allowDecimals,
                  maxAmount,
                )
            : field.onChange
        }
        disabled={disabled}
        className={`rounded-lg w-full ${isFocused ? 'border-mainblack-foreground' : ''} ${errorMessage ? 'border-error' : ''} ${inputClassName}`}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        endAdornment={endAdornment}
        placeholder={placeholder}
      />
    </div>
  )
}

export default ObInput
