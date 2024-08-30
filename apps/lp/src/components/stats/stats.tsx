'use client'

import { getStats } from '@/api/ob-api/ob-api'
import StatsItem from '@/components/stats/stats-item'
import { useBeraPrice } from '@/hooks/use-bera-price'
import { useQuery } from '@tanstack/react-query'
import React from 'react'

const Stats = () => {
  const { isLoading, data } = useQuery({
    queryKey: ['Stats'],
    queryFn: () => getStats(),
  })

  const { beraPrice } = useBeraPrice()

  return (
    <div className="flex-row gap-14 hidden sm:flex">
      <StatsItem
        title="Unique Users"
        value={data?.uniqueUsers}
        isLoading={isLoading}
      />
      <StatsItem
        title="Cumulative Traded Volume"
        value={(data?.totalVolume ?? 0) / (beraPrice ?? 1)}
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
