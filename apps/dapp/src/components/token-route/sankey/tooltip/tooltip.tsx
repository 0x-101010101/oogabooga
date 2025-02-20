import { DEFAULT_TOKEN_ICON } from '@/components/token-route/constant'
import { isNodeInvisible } from '@/components/token-route/sankey/sankey-helpers'
import TokenIcon from '@/components/token-route/sankey/tooltip/token-icon'
import type { LinkDataPoint } from '@/components/token-route/sankey/types'
import { useTokenIcons } from '@/hooks/use-token-icons'
import { formatLPName, isEqualAddress } from '@/lib/utils'

type TooltipProps = {
  activeIndexes?: number[]
  links: LinkDataPoint[]
  tooltipPosition: { x: number; y: number }
}

const Tooltip = ({ activeIndexes, links, tooltipPosition }: TooltipProps) => {
  const { data } = useTokenIcons()

  const source = links.find(
    (link) =>
      //@ts-ignore
      activeIndexes?.includes(link.index ?? 0) &&
      //@ts-ignore
      !isNodeInvisible(link.source.name),
  )
  const target = links.find(
    (link) =>
      //@ts-ignore
      activeIndexes?.includes(link.index ?? 0) &&
      //@ts-ignore
      !isNodeInvisible(link.target.name),
  )

  const sourceImg =
    data?.find((token) =>
      //@ts-ignore
      isEqualAddress(token.address, source?.source.name),
    )?.iconUrl ?? DEFAULT_TOKEN_ICON
  const targetImg =
    data?.find((token) =>
      //@ts-ignore
      isEqualAddress(token.address, target?.target.name),
    )?.iconUrl ?? DEFAULT_TOKEN_ICON

  const sourceX = 35
  const targetX = 140
  const arrowX = 90

  // @ts-ignore
  const sourceSymbol = source?.source.symbol ?? ''
  const sourceText =
    sourceSymbol.length > 8 ? `${sourceSymbol.slice(0, 8)}...` : sourceSymbol
  // @ts-ignore
  const targetSymbol = target?.target.symbol ?? ''
  const targetText =
    targetSymbol.length > 8 ? `${targetSymbol.slice(0, 8)}...` : targetSymbol

  return (
    <>
      <g transform={`translate(${tooltipPosition.x}, ${tooltipPosition.y})`}>
        <defs>
          <filter id="shadow-sm" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="5" />
            <feOffset dx="0" dy="5" result="offsetblur" />
            <feFlood floodColor="rgba(0,0,0,0.5)" />
            <feComposite in2="offsetblur" operator="in" />
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect
          x="0"
          y="0"
          width="240"
          height="80"
          rx="10"
          ry="10"
          fill="#262626"
          filter="url(#shadow-sm)"
        />
        <path
          d="M0,10 A10,10 0 0,1 10,0 L230,0 M230,0 A10,10 0 0,1 240,10 A10,10 0 0,0 230,1 L10,1 A10,10 0 0,0 0,10 Z"
          fill="rgba(255, 255, 255, 0.20)"
        />

        <TokenIcon url={sourceImg} width={20} height={20} x={10} y={10} />

        <text x={sourceX} y="24" fill="#FFF" fontFamily="Rubik" fontSize="12px">
          {/*@ts-ignore*/}
          {sourceText}
        </text>

        <g transform={`translate(${arrowX}, 10)`}>
          <path
            d="M12.5858 8.70714L9.29289 5.41421L10.7071 4L15.7071 9.00003L16.4142 9.70714L15.7071 10.4142L10.7071 15.4142L9.29289 14L12.5858 10.7071L3 10.7071V8.70714L12.5858 8.70714Z"
            fill="white"
          />
        </g>

        <TokenIcon url={targetImg} width={20} height={20} x={115} y={10} />
        <text x={targetX} y="25" fill="#FFF" fontFamily="Rubik" fontSize="12px">
          {/*@ts-ignore*/}
          {targetText}
        </text>

        <text
          x="10"
          y="45"
          fill="#787878"
          fontFamily="Rubik"
          fontSize="10px"
          fontWeight="300"
        >
          Pool: &nbsp;
          <tspan fill="#FFF">{formatLPName(source?.poolName ?? '')}</tspan>
        </text>
        <text
          x="10"
          y="60"
          fill="#787878"
          fontFamily="Rubik"
          fontSize="10px"
          fontWeight="300"
        >
          Share:&nbsp;
          <tspan fill="#FFF">{source?.value}%</tspan>
        </text>
      </g>
    </>
  )
}

export default Tooltip
