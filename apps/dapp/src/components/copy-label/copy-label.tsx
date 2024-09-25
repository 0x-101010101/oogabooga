import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import Image from 'next/image'
import type React from 'react'

type CopyLabelProps = {
  labelText?: string
  labelTextClasses?: string
  copyButtonText?: string
  preLabelText?: string
  disabled?: boolean
  contentToCopy?: string
  notStrikeDisabled?: boolean
  isButton?: boolean
  copyIconSize?: number
  successMessage?: string
}

const CopyLabel = ({
  labelText,
  copyButtonText,
  preLabelText,
  disabled,
  contentToCopy,
  notStrikeDisabled,
  isButton,
  labelTextClasses,
  copyIconSize = 10,
  successMessage = 'Copied to clipboard',
}: CopyLabelProps) => {
  const { toast } = useToast()
  const handleCopyLabelClick = (
    e: React.MouseEvent<HTMLDivElement, MouseEvent>,
  ) => {
    e.stopPropagation()
    if (!disabled) {
      navigator.clipboard.writeText(contentToCopy ?? '')
      toast({
        variant: 'default',
        description: Toast({
          text: successMessage,
          type: 'success',
        }),
      })
    }
  }

  return (
    <div
      className={`${isButton ? 'bg-[#262626] px-2 rounded-b-md h-[30px]' : ''} gap-1 overflow-hidden flex flex-row justify-between items-center cursor-pointer hover:opacity-50 ${disabled ? 'opacity-50 cursor-default' : 'pointer'}`}
      onClick={handleCopyLabelClick}
    >
      {preLabelText && (
        <p className="text-xs text-mainblack-foreground">{preLabelText}</p>
      )}
      {labelText && (
        <p
          className={`text-xs ${disabled && !notStrikeDisabled ? 'line-through' : ''} ${labelTextClasses ? labelTextClasses : ''}`}
        >
          {labelText}
        </p>
      )}
      <div
        className={`flex flex-row gap-2 ${disabled ? 'cursor-default' : 'cursor-pointer'}`}
      >
        <Image
          src="/copy-icon.svg"
          alt="copy"
          width={copyIconSize}
          height={copyIconSize}
        />
        {copyButtonText && <p className="text-[10px]">{copyButtonText}</p>}
      </div>
    </div>
  )
}

export default CopyLabel
