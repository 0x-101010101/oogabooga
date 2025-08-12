'use client'

import { useQuery } from '@tanstack/react-query'
import { getAnalytics } from '@/api/ob-api/ob-api'
import StatsItem from '@/components/stats/stats-item'
import { usePageSize } from '@/hooks/use-page-size'

const Stats = () => {
  const { isLoading, data, isError } = useQuery({
    queryKey: ['Stats'],
    queryFn: () => getAnalytics(),
    staleTime: 1000 * 60 * 2,
    refetchOnWindowFocus: false,
  })

  const { isMobile } = usePageSize()

  if (isError) {
    return null
  }

  return (
    <div className="flex flex-row justify-between items-center w-full lg:py-4 ">
      <StatsItem
        title="Unique Users"
        value={data?.totalUsers}
        isLoading={isLoading}
      />
      <StatsItem
        title={isMobile ? 'Traded Volume' : 'Cumulative Traded Volume'}
        value={data?.totalVolume}
        isLoading={isLoading}
        isUsd={true}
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
