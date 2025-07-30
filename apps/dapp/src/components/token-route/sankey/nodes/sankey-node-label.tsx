import {
  MOBILE_SANKEY_WIDTH,
  SMALL_SCREEN_SANKEY_WIDTH,
} from '@/components/token-route/sankey/constant'
import {
  calculateIconPosition,
  calculateTextPosition,
} from '@/components/token-route/sankey/nodes/helpers'
import type { PositioningContext } from '@/components/token-route/sankey/nodes/types'
import TokenIcon from '@/components/token-route/sankey/tooltip/token-icon'

interface SankeyNodeLabelProps {
  x: number
  y: number
  dy: string
  text: string
  height: number
  iconUrl?: string
  sankeyWidth: number
}

export const SankeyNodeLabel = ({
  text,
  iconUrl,
  sankeyWidth,
  ...textProps
}: SankeyNodeLabelProps) => {
  const isMobile = sankeyWidth === MOBILE_SANKEY_WIDTH
  const isSmallScreen = sankeyWidth === SMALL_SCREEN_SANKEY_WIDTH

  const isLargeIcon = textProps.height > 18
  const iconSize = isLargeIcon ? 16 : 12

  const label = text.length > 8 ? `${text.slice(0, 8)}...` : text

  const context: PositioningContext = {
    text,
    textProps,
    isMobile,
    isSmallScreen,
    isLargeIcon,
    iconSize,
  }

  const { imgOffsetX, iconOffsetY } = calculateIconPosition(context)
  const { textOffsetX, textOffsetY } = calculateTextPosition(context)

  return (
    <>
      {!(isSmallScreen && textProps.height < 50) && (
        <TokenIcon
          url={iconUrl}
          width={iconSize}
          height={iconSize}
          x={imgOffsetX}
          y={textProps.y + iconOffsetY}
        />
      )}

      {!isMobile && (
        <text
          {...textProps}
          y={textProps.y + textOffsetY}
          x={textProps.x + textOffsetX}
          fill="#FFF"
          fontSize={`${text.length > 5 ? 8 : 10}px`}
        >
          {label}
        </text>
      )}
    </>
  )
}
