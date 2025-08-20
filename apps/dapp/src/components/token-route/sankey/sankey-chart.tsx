import { useId } from 'react'
import Legend from '@/components/token-route/sankey/legend/legend'
import { SankeyLinks } from '@/components/token-route/sankey/links/sankey-links'
import { SankeyNodeLabels } from '@/components/token-route/sankey/nodes/sankey-node-labels'
import { SankeyNodes } from '@/components/token-route/sankey/nodes/sankey-nodes'
import Tooltip from '@/components/token-route/sankey/tooltip/tooltip'
import type {
  LinkDataPoint,
  NodeDataPoint,
} from '@/components/token-route/sankey/types'
import { useSankeyLinks } from '@/hooks/sankey/use-sankey-links'

interface SankeyChartProps {
  links: LinkDataPoint[]
  nodes: NodeDataPoint[]
  width: number
  height: number
}

const SankeyChart = ({ links, nodes, width, height }: SankeyChartProps) => {
  const {
    activeIndexes,
    setActiveIndexes,
    tooltipPosition,
    handleLinkMouseMove,
    handleLinkMouseOver,
    isLegendHovered,
    setIsLegendHovered,
    handleLegendMouseOver,
    sankeyHoverColors,
  } = useSankeyLinks({ links })
  const chartId = useId()

  return (
    <div style={{ width }} id={chartId}>
      <svg width={width} height={height}>
        <SankeyLinks
          links={links}
          activeIndexes={activeIndexes}
          onMouseMove={handleLinkMouseMove}
          handleMouseOver={handleLinkMouseOver}
          setActiveIndexes={setActiveIndexes}
          sankeyHoverColors={sankeyHoverColors}
        />
        <SankeyNodes nodes={nodes} />
        <SankeyNodeLabels nodes={nodes} sankeyWidth={width} />
        {!isLegendHovered && activeIndexes?.length && (
          <Tooltip
            activeIndexes={activeIndexes}
            links={links}
            tooltipPosition={tooltipPosition}
          />
        )}
      </svg>
      <Legend
        links={links}
        setActiveIndexes={setActiveIndexes}
        setIsLegendHovered={setIsLegendHovered}
        handleMouseOver={handleLegendMouseOver}
      />
    </div>
  )
}

export default SankeyChart
