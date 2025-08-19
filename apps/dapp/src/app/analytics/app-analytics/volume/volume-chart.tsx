'use client'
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
import { getTokenVolumeStats } from '@/api/ob-api/ob-api'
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
import { numberBigintStringValue } from '@/lib/utils'

const chartConfig = {
  volume: {
    label: 'Volume',
    color: '#404040',
  },
  cumulativeVolume: {
    label: 'Cumulative Volume',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig

const LEGEND_LABELS = {
  volume: 'Volume',
  cumulativeVolume: 'Cumulative Volume',
}

type VolumeTransactionsChartProps = {
  timeframe: TimeUnit
}

const VolumeChart = ({ timeframe }: VolumeTransactionsChartProps) => {
  const { chainId } = useObConfig()
  const { data: volumeStats, isFetching: isVolumeFetching } = useQuery({
    queryKey: ['volumeStats', timeframe, chainId],
    queryFn: () => getTokenVolumeStats(chainId ?? DEFAULT_CHAIN_ID, timeframe),
    enabled: !!timeframe,
  })

  const volumeTransactionsData = useMemo(() => {
    if (!volumeStats) return []

    const combined = volumeStats.reduce(
      (acc, volume) => {
        const date = volume.dateBucket.toString()
        if (!acc[date]) {
          acc[date] = { date, volume: 0, cumulativeVolume: 0 }
        }
        acc[date].volume += numberBigintStringValue(
          // @ts-expect-error
          String(volume.totalVolume === 'NaN' ? 0 : volume.totalVolume),
        )
        return acc
      },
      {} as {
        [key: string]: {
          date: string
          volume: number
          cumulativeVolume: number
        }
      },
    )

    let cumulativeVolume = 0
    Object.values(combined).forEach((entry) => {
      cumulativeVolume += Number.isNaN(entry.volume) ? 0 : entry.volume
      entry.cumulativeVolume = cumulativeVolume
    })

    return Object.values(combined).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    )
  }, [volumeStats])

  const [hoveredBar, setHoveredBar] = useState<any>()

  const handleClick = (_data: any, index: any) => {
    setHoveredBar(index)
  }

  if (isVolumeFetching)
    return (
      <div className="flex flex-row w-full h-full justify-center items-center">
        <ObLoader horizontal />
      </div>
    )

  if (!volumeStats) return null

  return (
    <div className="flex flex-row w-full h-full justify-center items-center">
      <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
        <ComposedChart accessibilityLayer data={volumeTransactionsData}>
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
            tickFormatter={(value) => formatNumberTick(value, true)}
            tick={{ fontSize: '10px', fontWeight: 500 }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            stroke="none"
            tickFormatter={(value) => formatNumberTick(value, true)}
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
            dataKey="volume"
            onMouseEnter={handleClick}
            yAxisId="left"
            fill="var(--color-volume)"
          >
            {volumeTransactionsData.map((_entry, index) => (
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
            dataKey="cumulativeVolume"
            stroke="var(--color-cumulativeVolume)"
            strokeWidth={2}
            yAxisId="right"
            dot={false}
          />
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

export default VolumeChart
