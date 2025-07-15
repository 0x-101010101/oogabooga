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
import { getTransactionsStats } from '@/api/ob-api/ob-api'
import { formatDateTick, formatNumberTick } from '@/app/analytics/utils'
import Message from '@/components/message/message'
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

const chartConfig = {
  totalTransactions: {
    label: 'Total Transactions',
    color: '#404040',
  },
  cumulativeTransactions: {
    label: 'Cumulative Transactions',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig

type VolumeTransactionsChartProps = {
  timeframe: TimeUnit
}

const LEGEND_LABELS = {
  totalTransactions: 'Total Transactions',
  cumulativeTransactions: 'Cumulative Transactions',
}

const TransactionChart = ({ timeframe }: VolumeTransactionsChartProps) => {
  const { chainId } = useObConfig()
  const {
    data: transactionsStats,
    isFetching: isTransactionsFetching,
    isError,
  } = useQuery({
    queryKey: ['transactionsStats', timeframe, chainId],
    queryFn: () => getTransactionsStats(chainId ?? DEFAULT_CHAIN_ID, timeframe),
  })

  const transactionsData = useMemo(() => {
    if (!transactionsStats) return []

    const sortedData = Object.values(transactionsStats).sort(
      (a, b) =>
        new Date(a.dateBucket).getTime() - new Date(b.dateBucket).getTime(),
    )

    let cumulativeSum = 0
    return sortedData.map((data) => {
      cumulativeSum += data.totalTransactions
      return {
        ...data,
        cumulativeTransactions: cumulativeSum,
      }
    })
  }, [transactionsStats])

  const [hoveredBar, setHoveredBar] = useState<any>()

  const handleClick = (_data: any, index: any) => {
    setHoveredBar(index)
  }

  if (isTransactionsFetching)
    return (
      <div className="flex flex-row w-full h-full justify-center items-center">
        <ObLoader horizontal />
      </div>
    )

  if (!transactionsStats || isError)
    return <Message text="Stats currently being updated" />

  return (
    <div className="flex flex-row w-full h-full justify-center items-center">
      <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
        <ComposedChart accessibilityLayer data={transactionsData}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="dateBucket"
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
                  LEGEND_LABELS[value as keyof typeof LEGEND_LABELS] || value
                }
              />
            }
          />
          <Bar
            dataKey="totalTransactions"
            onMouseEnter={handleClick}
            yAxisId="left"
            fill="var(--color-totalTransactions)"
          >
            {transactionsData.map((_entry, index) => (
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
            dataKey="cumulativeTransactions"
            stroke="var(--color-cumulativeTransactions)"
            strokeWidth={2}
            yAxisId="right"
            dot={false}
          />
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

export default TransactionChart
