import { useEffect, useState } from 'react'
import { CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts'
import type { Address } from 'viem'
import {
  beraColors,
  formatDateTick,
  formatNumberTick,
  getRgbaColor,
  hyperliquidColors,
} from '@/app/analytics/utils'
import ObLoader from '@/components/ob-loader/ob-loader'
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { DEFAULT_FROM_TOKEN, DEFAULT_TO_TOKEN } from '@/lib/constants/constants'
import { AppTheme } from '@/lib/types'
import { formatUsd, isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'

const chartConfig = {} satisfies ChartConfig

type TransactionsChartProps = {
  isFetching: boolean
  data: any
  tokens: string[]
}

const MultiLineChart = ({
  isFetching,
  data,
  tokens,
}: TransactionsChartProps) => {
  const tokenList = useOBStore.use.tokenList()
  const theme = useOBStore.use.theme()

  const [hiddenTokens, setHiddenTokens] = useState<string[]>([])
  const [hoveredToken, setHoveredToken] = useState<string>('')

  const colors = theme === AppTheme.HYPERLIQUID ? hyperliquidColors : beraColors

  useEffect(() => {
    setHiddenTokens(
      tokens.filter(
        (token) =>
          !isEqualAddress(token as Address, DEFAULT_TO_TOKEN.address) &&
          !isEqualAddress(token as Address, DEFAULT_FROM_TOKEN.address),
      ),
    )
  }, [tokens])

  const handleLegendClick = (token: string) => {
    setHiddenTokens((prev) =>
      prev.includes(token) ? prev.filter((t) => t !== token) : [...prev, token],
    )
  }

  if (isFetching)
    return (
      <div className="flex flex-row w-full h-full justify-center items-center min-h-[400px]">
        <ObLoader horizontal />
      </div>
    )

  if (!data) return null

  const getTokenSymbol = (address: Address): string => {
    return (
      tokenList
        .find((token) => isEqualAddress(token.address, address))
        ?.symbol?.toUpperCase() ?? 'Unknown'
    )
  }

  return (
    <div className="flex flex-row w-full h-full justify-center items-center grow max-h-[400px]">
      <ChartContainer config={chartConfig} className=" max-h-[400px] w-full">
        <ComposedChart accessibilityLayer data={data}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="dateBucket"
            tickMargin={10}
            tickFormatter={(value) => formatDateTick(value)}
            stroke="none"
            tick={{ fontSize: '10px', fontWeight: 500 }}
            minTickGap={25}
          />
          <YAxis
            stroke="none"
            tick={{ fontSize: '10px', fontWeight: 500 }}
            yAxisId="right"
            tickFormatter={(value) => formatNumberTick(value, true)}
            scale="log"
            domain={['auto', 'auto']}
            allowDataOverflow={true}
          />

          <ChartTooltip
            content={
              <ChartTooltipContent
                className="bg-black border-none"
                indicator="dot"
                labelFormatter={(value) => formatDateTick(value)}
                itemLabelFormatter={(value) => getTokenSymbol(value as Address)}
                itemValueFormatter={(value) => formatUsd(value)}
              />
            }
            cursor={{
              stroke: '#E5CBAC',
              strokeWidth: 1,
              strokeDasharray: '2 2',
            }}
          />
          <ChartLegend
            content={
              <ChartLegendContent
                hiddenTokens={hiddenTokens}
                onElemClick={(dataKey) => {
                  handleLegendClick(dataKey as string)
                }}
                onElemHover={(dataKey) => {
                  setHoveredToken(dataKey as string)
                }}
                labelFormatter={(value) => getTokenSymbol(value as Address)}
              />
            }
          />
          {tokens.map((token, i) =>
            !hiddenTokens.includes(token) ? (
              <Line
                key={token}
                type="monotone"
                dataKey={token}
                stroke={
                  hoveredToken === token
                    ? '#F5C142'
                    : hoveredToken.length > 0
                      ? getRgbaColor(colors[i % colors.length], 0.5)
                      : colors[i % colors.length]
                }
                strokeWidth={2}
                yAxisId="right"
                dot={false}
              />
            ) : null,
          )}
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

export default MultiLineChart
