import SankeyChart from '@/components/token-route/sankey/sankey-chart'
import { useSankey } from '@/hooks/sankey/use-sankey'

interface SankeyChartProps {
  width: number
  height: number
}

export const SankeyChartWrapper = ({ width, height }: SankeyChartProps) => {
  const { nodes, links } = useSankey({ width, height })

  if (!nodes || !links) return null

  return (
    <SankeyChart width={width} height={height} links={links} nodes={nodes} />
  )
}
