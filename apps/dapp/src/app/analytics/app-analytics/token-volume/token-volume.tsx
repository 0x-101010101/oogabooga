'use client'
import { getTokenVolumeStats } from '@/api/ob-api/ob-api'
import type { TokenVolumeStats } from '@/api/ob-api/types'
import MultiLineChart from '@/app/analytics/app-analytics/token-volume/multi-line-chart'
import { TIMEFRAME_OPTIONS } from '@/app/analytics/constant'
import Message from '@/components/message/message'
import ObCard from '@/components/ob-card/ob-card'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useOBStore } from '@/store/store'
import type { TimeUnit } from '@oogabooga/indexer/types'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import type { Address } from 'viem'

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
  const tokenList = useOBStore.use.tokenList()
  const [timeframe, setTimeframe] = useState<TimeUnit>('day')
  const { chainId } = useObConfig()

  const { data, isFetching, isError } = useQuery({
    queryKey: ['getTransactionsStats', timeframe, chainId],
    queryFn: () => getTokenVolumeStats(chainId ?? DEFAULT_CHAIN_ID, timeframe),
  })

  const tokenListAddresses = useMemo(() => {
    return tokenList.map((token: { address: Address }) =>
      token.address.toLowerCase(),
    )
  }, [tokenList])

  const sortedData = useMemo(() => {
    if (!data) return []

    return data.filter((e) =>
      tokenListAddresses.includes(e.token.toLowerCase() as Address),
    )
  }, [data, tokenListAddresses])

  const transformedData = useMemo(() => {
    if (sortedData) {
      return transformData(sortedData)
    }
    return []
  }, [sortedData])

  const tokens = [...new Set(sortedData?.map((item) => item.token))]

  return (
    <ObCard
      header="Tokens Volume"
      containerClasses="flex flex-col flex-1 lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[1280px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden"
      contentClasses="flex p-2! border-none grow min-h-[400px]"
      content={
        isError ? (
          <Message
            text="Stats currently being updated"
            classes="min-h-[400px]"
          />
        ) : (
          <MultiLineChart
            isFetching={isFetching}
            tokens={tokens}
            data={transformedData}
          />
        )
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
