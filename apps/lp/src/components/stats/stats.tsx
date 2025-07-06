'use client'

import { useQuery } from '@tanstack/react-query'
import { getAnalytics } from '@/api/ob-api/ob-api'
import StatsItem from '@/components/stats/stats-item'
import { useBeraPrice } from '@/hooks/use-bera-price'

const Stats = () => {
  const { isLoading, data, isError } = useQuery({
    queryKey: ['Stats'],
    queryFn: () => getAnalytics(),
    staleTime: 1000 * 60 * 2,
    refetchOnWindowFocus: false,
  })

  const { beraPrice } = useBeraPrice()

  if (isError) {
    return null
  }

  return (
    <div className="flex-row gap-14 hidden sm:flex">
      <StatsItem
        title="Unique Users"
        value={data?.totalUsers}
        isLoading={isLoading}
      />
      <StatsItem
        title="Cumulative Traded Volume"
        value={
          Number.parseInt(data?.totalVolume.toString() ?? '0') /
          (beraPrice ?? 1)
        }
        isLoading={isLoading}
        isBera={!!beraPrice}
        isUsd={!beraPrice}
      />
      <StatsItem
        title="Liquidity Sources"
        value={data?.integrations}
        isLoading={isLoading}
      />
    </div>
  )
}

export default Stats
