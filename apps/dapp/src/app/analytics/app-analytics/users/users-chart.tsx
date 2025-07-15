import type { TimeUnit } from '@oogabooga/indexer/types'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { Bar, CartesianGrid, Cell, ComposedChart, XAxis, YAxis } from 'recharts'
import { getUsersStats } from '@/api/ob-api/ob-api'
import { USERS_LABELS } from '@/app/analytics/constant'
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
import { isBeraChain } from '@/lib/utils'

const chartConfig = {
  returningUsers: {
    label: 'Returning Users',
    color: isBeraChain(DEFAULT_CHAIN_ID) ? '#BF9540' : '#0c9f88',
  },
  newUsers: {
    label: 'New Users',
    color: isBeraChain(DEFAULT_CHAIN_ID) ? '#BF6A40' : '#14b8a6',
  },
  totalUsers: {
    label: 'Total Users',
    color: isBeraChain(DEFAULT_CHAIN_ID) ? '#BFBF40' : '#5eead4',
  },
} satisfies ChartConfig

type UsersChartProps = {
  timeframe: TimeUnit
}

const UsersChart = ({ timeframe }: UsersChartProps) => {
  const { chainId } = useObConfig()
  const { data, isFetching, isError } = useQuery({
    queryKey: ['usersQuery', timeframe, chainId],
    queryFn: () => getUsersStats(chainId ?? DEFAULT_CHAIN_ID, timeframe),
  })

  const sortedData = useMemo(
    () =>
      data?.sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      ),
    [data],
  )

  if (isFetching)
    return (
      <div className="flex flex-row w-full h-full justify-center items-center">
        <ObLoader horizontal />
      </div>
    )

  if (!sortedData || isError)
    return <Message text="Stats currently being updated" />

  return (
    <div className="flex flex-row w-full h-full justify-center items-center">
      <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
        <ComposedChart accessibilityLayer data={sortedData}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickMargin={10}
            tickFormatter={formatDateTick}
            stroke="none"
            tick={{ fontSize: '10px', fontWeight: 500 }}
            minTickGap={25}
          />
          <YAxis
            yAxisId="left"
            stroke="none"
            tickFormatter={(value) => formatNumberTick(value)}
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
                  USERS_LABELS[value as keyof typeof USERS_LABELS]
                }
              />
            }
          />
          <Bar
            dataKey="totalUsers"
            yAxisId="left"
            fill={chartConfig.totalUsers.color}
          >
            {sortedData.map((_entry, index) => (
              <Cell
                cursor="pointer"
                fill={chartConfig.totalUsers.color}
                key={`cell-${index}`}
                radius={5}
              />
            ))}
          </Bar>
          <Bar
            dataKey="returningUsers"
            yAxisId="left"
            fill={chartConfig.returningUsers.color}
          >
            {sortedData.map((_entry, index) => (
              <Cell
                cursor="pointer"
                fill={chartConfig.returningUsers.color}
                key={`cell-${index}`}
                radius={5}
              />
            ))}
          </Bar>
          <Bar
            dataKey="newUsers"
            yAxisId="left"
            fill={chartConfig.newUsers.color}
          >
            {sortedData.map((_entry, index) => (
              <Cell
                cursor="pointer"
                fill={chartConfig.newUsers.color}
                key={`cell-${index}`}
                radius={5}
              />
            ))}
          </Bar>
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

export default UsersChart
