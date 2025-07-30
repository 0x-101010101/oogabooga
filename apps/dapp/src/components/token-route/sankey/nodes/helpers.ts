import type { PositioningContext } from '@/components/token-route/sankey/nodes/types'
import { isNodeInvisible } from '@/components/token-route/sankey/sankey-helpers'
import type { NodeDataPoint } from '@/components/token-route/sankey/types'

export const getNodeCoordinates = (node: NodeDataPoint) => {
  const { x0, x1, y0, y1 } = node

  const isHiddenNode = isNodeInvisible(node.name)
  const width = x0 !== undefined && x1 !== undefined ? x1 - x0 : undefined
  const height = y0 !== undefined && y1 !== undefined ? y1 - y0 : undefined

  if (isHiddenNode) {
    node.x1 = x0
    node.y1 = y0
  }

  return {
    x: x0,
    y: y0,
    width: isHiddenNode ? 0 : width,
    height: isHiddenNode ? 0 : (height ?? 0) + 5,
  }
}

export const isFilledSankeyNode = (
  node: NodeDataPoint,
): node is Required<NodeDataPoint> => {
  return (
    node.x0 !== undefined &&
    node.x1 !== undefined &&
    node.y0 !== undefined &&
    node.y1 !== undefined
  )
}

const TEXT_ANCHOR = 'middle'
export const getTextProps = (
  { x0, x1, y0, y1 }: Required<NodeDataPoint>,
  isIconUrl: boolean,
) => {
  const height = y1 - y0

  const x = (x1 + x0 - (isIconUrl ? 5 : 0)) / 2
  const y = (y1 + y0 - 10) / 2

  return {
    height,
    x,
    y,
    textAnchor: TEXT_ANCHOR,
    dy: '10px',
  } as const
}

export const calculateIconPosition = (context: PositioningContext) => {
  const { text, textProps, isMobile, isSmallScreen, isLargeIcon, iconSize } =
    context

  let imgOffsetX = textProps.x
  let iconOffsetY = isLargeIcon ? -2 : 0

  if (isMobile) {
    if (textProps.height <= 30) {
      if (iconSize === 16) {
        imgOffsetX -= 5
        iconOffsetY -= 2
      } else {
        imgOffsetX -= 4
        iconOffsetY += 1
      }
    } else {
      if (iconSize === 16) {
        imgOffsetX -= 5
      } else {
        imgOffsetX -= 4
      }
    }
  } else if (isSmallScreen) {
    imgOffsetX -= 5
    iconOffsetY -= 8
  } else if (text.length <= 3) {
    imgOffsetX -= 20
  } else if (text.length <= 4) {
    imgOffsetX -= 22
  } else if (text.length > 8) {
    imgOffsetX -= 29
  } else {
    imgOffsetX -= 25
  }

  return { imgOffsetX, iconOffsetY }
}

export const calculateTextPosition = (context: PositioningContext) => {
  const { text, isSmallScreen, textProps } = context

  let textOffsetX
  let textOffsetY = 0

  if (text.length <= 2) {
    textOffsetX = 7
  } else if (text.length <= 3) {
    textOffsetX = 11
  } else if (text.length <= 4) {
    textOffsetX = 12
  } else {
    textOffsetX = 13
  }

  if (isSmallScreen) {
    if (!(isSmallScreen && textProps.height < 50)) {
      textOffsetY = 9
    }

    if (text.length <= 2) {
      textOffsetX -= 4
    } else if (text.length <= 3) {
      textOffsetX -= 8
    } else if (text.length <= 4) {
      textOffsetX -= 8
    } else {
      textOffsetX -= 9
    }
  }

  return { textOffsetX, textOffsetY }
}
