import type { Address } from 'viem'
import { DEFAULT_TOKEN_ICON } from '@/components/token-route/constant'
import {
  getTextProps,
  isFilledSankeyNode,
} from '@/components/token-route/sankey/nodes/helpers'
import { SankeyNodeLabel } from '@/components/token-route/sankey/nodes/sankey-node-label'
import { isNodeInvisible } from '@/components/token-route/sankey/sankey-helpers'
import type { NodeDataPoint } from '@/components/token-route/sankey/types'
import { useTokenIcons } from '@/hooks/use-token-icons'
import { isEqualAddress } from '@/lib/utils'

interface SankeyNodeLabelsProps {
  nodes: NodeDataPoint[]
  sankeyWidth: number
}

export const SankeyNodeLabels = ({
  nodes,
  sankeyWidth,
}: SankeyNodeLabelsProps) => {
  const { data } = useTokenIcons()
  return (
    <g>
      {nodes.map((node) => {
        if (!isFilledSankeyNode(node) || isNodeInvisible(node.name)) return null

        //@ts-ignore
        const text = node.symbol ?? ''
        const iconUrl =
          data?.find((token) =>
            isEqualAddress(token.address, node.name as Address),
          )?.iconUrl ?? DEFAULT_TOKEN_ICON

        const textProps = getTextProps(node, !!iconUrl)

        return (
          <SankeyNodeLabel
            {...textProps}
            text={text}
            key={node.name}
            iconUrl={iconUrl}
            sankeyWidth={sankeyWidth}
          />
        )
      })}
    </g>
  )
}
