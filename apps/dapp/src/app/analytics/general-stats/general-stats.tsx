'use client'

import { getGeneralAnalytics } from '@/api/ob-api/ob-api'
import AnalyticsHighlights from '@/app/analytics/general-stats/highlights/analytics-highlights'
import TokenVolume from '@/app/analytics/general-stats/token-volume'
import Volume from '@/app/analytics/volume/volume'
import ObCard from '@/components/ob-card/ob-card'
import { usePageSize } from '@/hooks/use-page-size'
import { useQuery } from '@tanstack/react-query'

const GeneralStats = () => {
  const { isMobile } = usePageSize()
  const { data, isLoading } = useQuery({
    queryKey: ['getGeneralAnalytics'],
    queryFn: () => getGeneralAnalytics(),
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
      <AnalyticsHighlights data={highlightsData} isFetching={isLoading} />
      <div
        className={`flex flex-row ${isMobile ? 'gap-2 flex-col' : 'gap-4'} `}
      >
        <ObCard
          header="Total Volume"
          containerClasses="flex flex-col flex-1 lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[1200px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden"
          contentClasses="flex flex-col justify-center items-center !p-2 border-none flex-grow min-h-[400px] max-h-[380px]"
          content={
            <TokenVolume
              data={data?.totalVolumesByToken}
              isLoading={isLoading}
            />
          }
        />
        <Volume />
      </div>
    </>
  )
}

export default GeneralStats
