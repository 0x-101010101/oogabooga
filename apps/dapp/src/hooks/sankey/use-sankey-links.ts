import type React from 'react'
import { useState } from 'react'
import { SANKEY_HOVER_PALETTES } from '@/components/token-route/color-settings/palette'
import {
  MOBILE_SANKEY_HEIGHT,
  TOOLTIP_HEIGHT,
  TOOLTIP_OFFSET,
  TOOLTIP_OFFSET_MOBILE,
  TOOLTIP_WIDTH,
  TOOLTIP_X_OFFSET,
  TOOLTIP_X_OFFSET_MOBILE,
} from '@/components/token-route/sankey/constant'
import { isNodeInvisible } from '@/components/token-route/sankey/sankey-helpers'
import type { LinkDataPoint } from '@/components/token-route/sankey/types'
import { useOBPersistedStore } from '@/store/persisted-store'

type UseSankeyLinksResult = {
  activeIndexes?: number[]
  setActiveIndexes: React.Dispatch<React.SetStateAction<number[] | undefined>>
  handleLinkMouseMove: (e: React.MouseEvent<SVGPathElement, MouseEvent>) => void
  tooltipPosition: { x: number; y: number }
  isLegendHovered: boolean
  handleLinkMouseOver: (i: number) => void
  handleLegendMouseOver: (legend: string) => void
  setIsLegendHovered: (value: boolean) => void
  sankeyHoverColors: { [key: string]: string }
}

type UseSankeyLinksProps = {
  links?: LinkDataPoint[]
}

export const useSankeyLinks = ({
  links,
}: UseSankeyLinksProps): UseSankeyLinksResult => {
  const sankeyPalette = useOBPersistedStore.use.sankeyPalette()
  // hovered Links indexes array
  const [activeIndexes, setActiveIndexes] = useState<number[] | undefined>(
    undefined,
  )

  //Links tooltip coordinates
  const [linkMouseCoordinates, setLinkMouseCoordinates] = useState({
    x: 0,
    y: 0,
  })
  const handleLinkMouseMove = (
    e: React.MouseEvent<SVGPathElement, MouseEvent>,
  ) => {
    const svg = e.currentTarget.ownerSVGElement!
    const point = svg.createSVGPoint()

    point.x = e.clientX
    point.y = e.clientY
    const cursor = point.matrixTransform(svg.getScreenCTM()?.inverse())

    if (svg.clientHeight > MOBILE_SANKEY_HEIGHT) {
      const y =
        cursor.y > svg.clientHeight - TOOLTIP_HEIGHT
          ? cursor.y - TOOLTIP_HEIGHT
          : cursor.y + TOOLTIP_OFFSET
      const x =
        cursor.x > svg.clientWidth - TOOLTIP_WIDTH
          ? cursor.x - TOOLTIP_X_OFFSET
          : cursor.x + TOOLTIP_OFFSET

      setLinkMouseCoordinates({ x, y })
    } else {
      const x =
        cursor.x > svg.clientWidth - TOOLTIP_WIDTH
          ? cursor.x - TOOLTIP_X_OFFSET_MOBILE
          : cursor.x - TOOLTIP_OFFSET_MOBILE

      if (cursor.y > 100) {
        setLinkMouseCoordinates({ x, y: 10 })
      } else {
        setLinkMouseCoordinates({ x, y: 110 })
      }
    }
  }
  //end Links tooltip coordinates

  const [isLegendHovered, setIsLegendHovered] = useState(false)

  const handleLinkMouseOver = (i: number) => {
    if (
      //@ts-expect-error
      isNodeInvisible(links?.[i].target.name) ||
      //@ts-expect-error
      isNodeInvisible(links?.[i].source.name)
    ) {
      const activeLinksIndexes = links
        ?.map((link, index) =>
          //@ts-expect-error
          link?.hoverId === links[i].hoverId ? index : -1,
        )
        .filter((index) => index !== -1)
      setActiveIndexes(activeLinksIndexes)
    } else {
      setActiveIndexes([i])
    }
  }

  const handleLegendMouseOver = (legend: string) => {
    setIsLegendHovered(true)
    const activeLinksIndexes = (links ?? [])
      ?.filter((link) => link.liquidityProvider === legend)
      .map((link) => link.index ?? 0)
    setActiveIndexes(activeLinksIndexes)
  }

  return {
    activeIndexes,
    setActiveIndexes,
    handleLinkMouseMove,
    tooltipPosition: { x: linkMouseCoordinates.x, y: linkMouseCoordinates.y },
    isLegendHovered,
    handleLinkMouseOver,
    setIsLegendHovered,
    handleLegendMouseOver,
    sankeyHoverColors: SANKEY_HOVER_PALETTES[sankeyPalette],
  }
}
