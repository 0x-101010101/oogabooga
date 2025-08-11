'use client'

import { Button } from '@/components/ui/button'
import { usePageSize } from '@/hooks/use-page-size'
import { Breakpoints } from '@/lib/constants/constants'

interface MobileNavButtonProps {
  showSwapForm: boolean
  onToggle: () => void
}

const MobileNavButton = ({ showSwapForm, onToggle }: MobileNavButtonProps) => {
  const { isMobile, breakpoint } = usePageSize()

  if (!isMobile) return null

  const iconSize = breakpoint === Breakpoints.XL ? 20 : 16

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onToggle}
      className="mt-0! p-0 h-[32px] w-[32px] min-w-0 xl:h-[40px] xl:w-[40px]"
      aria-label={
        showSwapForm ? 'Switch to Aggregators' : 'Switch to Swap Form'
      }
    >
      {showSwapForm ? (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="9,18 15,12 9,6" />
        </svg>
      ) : (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="15,18 9,12 15,6" />
        </svg>
      )}
    </Button>
  )
}

export default MobileNavButton
