'use client'
import { getTokenVolumeStats } from '@/api/ob-api/ob-api'
import type { TokenVolumeStats } from '@/api/ob-api/types'
import MultiLineChart from '@/app/analytics/app-analytics/token-volume/multi-line-chart'
import { TIMEFRAME_OPTIONS } from '@/app/analytics/constant'
import ObCard from '@/components/ob-card/ob-card'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { TimeUnit } from '@oogabooga/indexer/types'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

const transformData = (data: TokenVolumeStats) => {
  const transformed: { [key: string]: { [key: string]: number | string } } = {}

  data.forEach((item: any) => {
    const { token, dateBucket, totalVolume } = item
    if (!transformed[dateBucket]) {
      transformed[dateBucket] = { dateBucket }
    }
    transformed[dateBucket][token] = Number.parseFloat(totalVolume)
  })

  return Object.values(transformed)
}

const TokenVolume = () => {
  const [timeframe, setTimeframe] = useState<TimeUnit>(TimeUnit.Day)
  const { chainId } = useObConfig()

  const { data, isFetching } = useQuery({
    queryKey: ['getTransactionsStats', timeframe, chainId],
    queryFn: () => getTokenVolumeStats(chainId ?? DEFAULT_CHAIN_ID, timeframe),
  })

  const transformedData = useMemo(() => {
    if (data) {
      return transformData(data)
    }
    return []
  }, [data])

  const tokens = [...new Set(data?.map((item) => item.token))]

  return (
    <ObCard
      header="Tokens Volume"
      containerClasses="flex flex-col flex-1 lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[1280px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden"
      contentClasses="flex !p-2 border-none flex-grow min-h-[400px]"
      content={
        <MultiLineChart
          isFetching={isFetching}
          tokens={tokens}
          data={transformedData}
        />
      }
      headerEndAdornment={
        <ObTabs
          tabs={TIMEFRAME_OPTIONS}
          activeTab={timeframe}
          handleTabChange={setTimeframe}
        />
      }
    />
  )
}

export default TokenVolume
