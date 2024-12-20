import { getHoldingStats } from '@/api/ob-api/ob-api'
import AnalyticsHighlights from '@/app/analytics/app-analytics/general-stats/highlights/analytics-highlights'
import { OB_ANALYTICS_FIELD_NAMES } from '@/app/analytics/constant'
import { OOGA_BUCKS_TOKEN_DETAILS } from '@/app/oogabucks/constant'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { formatBigIntTokenAmount } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

const GeneralStats = () => {
  const { chainId } = useObConfig()
  const { data: holdingStats, isLoading } = useQuery({
    queryKey: ['getHoldingStats', chainId],
    queryFn: () => getHoldingStats(chainId ?? DEFAULT_CHAIN_ID),
  })

  const formattedHoldingStats = useMemo(() => {
    const curData = holdingStats?.holdingRate

    return curData
      ? Object.keys(curData).reduce(
          (acc, key) => {
            const value = curData[key as keyof typeof curData]
            if (typeof value === 'number') {
              acc[key] = value
            } else if (typeof value === 'string') {
              if (key === 'holdingRate') {
                acc[key] = Number(value)
                return acc
              }
              acc[key] = Number(
                formatBigIntTokenAmount(
                  BigInt(value),
                  OOGA_BUCKS_TOKEN_DETAILS.decimals,
                ),
              )
            }
            return acc
          },
          {} as Record<string, number>,
        )
      : {}
  }, [holdingStats])
  return (
    <AnalyticsHighlights
      data={formattedHoldingStats}
      isFetching={isLoading}
      fieldNames={OB_ANALYTICS_FIELD_NAMES}
    />
  )
}

export default GeneralStats
