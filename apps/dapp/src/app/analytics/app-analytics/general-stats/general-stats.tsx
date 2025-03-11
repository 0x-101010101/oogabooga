'use client'

import { getGeneralAnalytics } from '@/api/ob-api/ob-api'
import AnalyticsHighlights from '@/app/analytics/app-analytics/general-stats/highlights/analytics-highlights'
import TokenVolume from '@/app/analytics/app-analytics/general-stats/token-volume'
import Volume from '@/app/analytics/app-analytics/volume/volume'
import { APP_ANALYTICS_FIELD_NAMES } from '@/app/analytics/constant'
import ObCard from '@/components/ob-card/ob-card'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { useQuery } from '@tanstack/react-query'

const GeneralStats = () => {
  const { isMobile } = usePageSize()
  const { chainId } = useObConfig()

  const { data, isLoading, isError } = useQuery({
    queryKey: ['getGeneralAnalytics', chainId],
    queryFn: () => getGeneralAnalytics(chainId ?? DEFAULT_CHAIN_ID),
  })

  const highlightsData = data
    ? Object.keys(data).reduce(
        (acc, key) => {
          if (key === 'integrations') {
            return acc
          }
          const value = data[key as keyof typeof data]
          if (typeof value === 'number') {
            acc[key] = value
          }

          if (typeof value === 'string') {
            acc[key] = Number((value as string).split('.')[0])
          }
          return acc
        },
        {} as Record<string, number>,
      )
    : {}

  return (
    <>
      <AnalyticsHighlights
        data={highlightsData}
        isFetching={isLoading}
        fieldNames={APP_ANALYTICS_FIELD_NAMES}
        digits={0}
        isError={isError}
      />
      <div
        className={`flex flex-row ${isMobile ? 'gap-4 flex-col!' : 'gap-4'} `}
      >
        <ObCard
          header="Total Volume"
          containerClasses="flex flex-col flex-1 lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[1200px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden"
          contentClasses="flex flex-col justify-center items-center p-2! border-none grow min-h-[400px] max-h-[380px]"
          content={
            <TokenVolume
              data={data?.totalVolumesByToken}
              isLoading={isLoading}
              isError={isError}
            />
          }
        />
        <Volume />
      </div>
    </>
  )
}

export default GeneralStats
