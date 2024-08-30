import { formatLPLegend } from '@/components/token-route/sankey/legend/helper'
import React from 'react'

type LegendItemProps = {
  legend: { liquidityProvider: string; color?: string }
  handleMouseOver: (legend: string) => void
  handleMouseOut: () => void
}

const LegendItem = ({
  legend,
  handleMouseOver,
  handleMouseOut,
}: LegendItemProps) => {
  return (
    <div
      className="flex flex-row gap-1 items-center cursor-pointer hover:opacity-80"
      onMouseOver={() => handleMouseOver(legend.liquidityProvider)}
      onMouseOut={handleMouseOut}
    >
      <div
        className={'rounded-sm w-[20px] h-[20px]'}
        //@ts-ignore
        style={{ backgroundColor: `${legend.color}` }}
      />
      <p className="text-[11px]">{formatLPLegend(legend.liquidityProvider)}</p>
    </div>
  )
}

export default LegendItem
