import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { ReactNode } from 'react'

interface ObTooltipProps {
  trigger: ReactNode
  text: string
  textClasses?: string
}

const ObTooltip = ({ trigger, text, textClasses }: ObTooltipProps) => {
  return (
    <TooltipProvider delayDuration={0}>
      <Tooltip>
        <TooltipTrigger>{trigger}</TooltipTrigger>
        <TooltipContent>
          <p className={textClasses}>{text}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export default ObTooltip
