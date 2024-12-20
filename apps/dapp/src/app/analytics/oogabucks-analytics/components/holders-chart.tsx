'use client'
import { getHoldersCumulative } from '@/api/ob-api/ob-api'
import { formatDateTick, formatNumberTick } from '@/app/analytics/utils'
import ObLoader from '@/components/ob-loader/ob-loader'
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import type { TimeUnit } from '@oogabooga/indexer/types'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from 'recharts'

const chartConfig = {
  holders: {
    label: 'New holders',
    color: '#404040',
  },
  cumulativeHolders: {
    label: 'Total Holders',
    color: '#F5C142',
  },
} satisfies ChartConfig

const LEGEND_LABELS = {
  holders: 'Holders',
  cumulativeHolders: 'Cumulative Holders',
}

type HoldersChartProps = {
  timeframe: TimeUnit
}

const HoldersChart = ({ timeframe }: HoldersChartProps) => {
  const { chainId } = useObConfig()
  const { data: holdersData, isFetching: isHoldersFetching } = useQuery({
    queryKey: ['getHoldersCumulative', timeframe, chainId],
    queryFn: () => getHoldersCumulative(chainId ?? DEFAULT_CHAIN_ID, timeframe),
  })

  const transformedHoldersData = useMemo(() => {
    if (!holdersData) return []

    return holdersData?.map((data, index, array) => {
      const previousCumulativeHolders = index > 0 ? array[index - 1].holders : 0
      const holders = data.holders - previousCumulativeHolders

      return {
        ...data,
        holders,
        cumulativeHolders: data.holders,
      }
    })
  }, [holdersData])

  const [hoveredBar, setHoveredBar] = useState<any>()

  const handleClick = (_data: any, index: any) => {
    setHoveredBar(index)
  }

  if (isHoldersFetching)
    return (
      <div className="flex flex-row w-full h-full justify-center items-center">
        <ObLoader horizontal />
      </div>
    )

  if (!holdersData) return null

  return (
    <div className="flex flex-row w-full h-full justify-center items-center">
      <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
        <ComposedChart accessibilityLayer data={transformedHoldersData}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickMargin={10}
            stroke="none"
            tickFormatter={(value) => formatDateTick(value)}
            tick={{ fontSize: '10px', fontWeight: 500 }}
            minTickGap={25}
          />
          <YAxis
            yAxisId="left"
            stroke="none"
            tickFormatter={(value) => formatNumberTick(value, false)}
            tick={{ fontSize: '10px', fontWeight: 500 }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            stroke="none"
            tickFormatter={(value) => formatNumberTick(value, false)}
            tick={{ fontSize: '10px', fontWeight: 500 }}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                className="bg-black border-none"
                indicator="dot"
                labelFormatter={(value) => formatDateTick(value)}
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
                labelFormatter={(value) =>
                  LEGEND_LABELS[value as keyof typeof LEGEND_LABELS]
                }
              />
            }
          />
          <Bar
            dataKey="holders"
            onMouseEnter={handleClick}
            yAxisId="left"
            fill="var(--color-holders)"
          >
            {transformedHoldersData.map((_entry, index) => (
              <Cell
                cursor="pointer"
                fill={index === hoveredBar ? '#787878' : '#404040'}
                key={`cell-${index}`}
                radius={5}
              />
            ))}
          </Bar>
          <Line
            type="monotone"
            dataKey="cumulativeHolders"
            stroke="var(--color-cumulativeHolders)"
            strokeWidth={2}
            yAxisId="right"
            dot={false}
          />
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

export default HoldersChart
