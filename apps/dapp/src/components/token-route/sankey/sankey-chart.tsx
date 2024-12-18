import Legend from '@/components/token-route/sankey/legend/legend'
import { SankeyLinks } from '@/components/token-route/sankey/links/sankey-links'
import { SankeyNodeLabels } from '@/components/token-route/sankey/nodes/sankey-node-labels'
import { SankeyNodes } from '@/components/token-route/sankey/nodes/sankey-nodes'
import Tooltip from '@/components/token-route/sankey/tooltip/tooltip'
import { useSankey } from '@/hooks/sankey/use-sankey'
import { useSankeyLinks } from '@/hooks/sankey/use-sankey-links'

interface SankeyChartProps {
  width: number
  height: number
}

export const SankeyChart = ({ width, height }: SankeyChartProps) => {
  const { nodes, links } = useSankey({ width, height })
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

  if (!nodes || !links) return null

  return (
    <>
      <div style={{ width }} id="sankey-chart-route">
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
    </>
  )
}
