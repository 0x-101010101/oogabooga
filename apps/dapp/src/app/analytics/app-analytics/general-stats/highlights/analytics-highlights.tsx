'use client'
import { AnalyticsItem } from '@/app/analytics/app-analytics/general-stats/highlights/analytics-item'
import type { AnalyticsFieldFormat } from '@/app/analytics/constant'
import ObCard from '@/components/ob-card/ob-card'
import ObLoader from '@/components/ob-loader/ob-loader'
import { usePageSize } from '@/hooks/use-page-size'
import { Breakpoints } from '@/lib/constants/constants'

type AnalyticsHighlightsProps = {
  data: Record<string, number>
  isFetching: boolean
  fieldNames?: Record<string, { label: string; format: AnalyticsFieldFormat }>
  digits?: number
  isError: boolean
}

const AnalyticsHighlights = ({
  data,
  isFetching,
  fieldNames,
  digits = 2,
  isError,
}: AnalyticsHighlightsProps) => {
  const { isMobile, breakpoint } = usePageSize()

  if (!data || isError) return null

  const isXsBreakpoint = breakpoint === Breakpoints.XS

  if (isMobile) {
    return (
      <ObCard
        containerClasses="pb-0! flex flex-col flex-1  w-full  m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden"
        contentClasses="pb-0! p-2! pr-2! border-none grow"
        content={
          isFetching ? (
            <div className="min-h-[94px] pt-[20px] flex flex-row w-full h-full justify-center items-center">
              <ObLoader />
            </div>
          ) : (
            <div
              className={`flex flex-row justify-between ${isXsBreakpoint ? 'gap-2 p-1 grid grid-cols-3' : 'gap-4'} flex-wrap`}
            >
              {Object.keys(data).map((item) => (
                <AnalyticsItem
                  title={fieldNames ? fieldNames[item].label : item}
                  value={data[item as keyof typeof data]}
                  format={fieldNames ? fieldNames[item].format : 'number'}
                  key={item}
                  isMobile={isMobile}
                  digits={digits}
                />
              ))}
            </div>
          )
        }
      />
    )
  }

  return (
    <div className="flex flex-row justify-between gap-4 flex-wrap">
      {Object.keys(data).map((item) => (
        <AnalyticsItem
          title={fieldNames ? fieldNames[item].label : item}
          value={data[item as keyof typeof data]}
          format={fieldNames ? fieldNames[item].format : 'number'}
          key={item}
          digits={digits}
        />
      ))}
    </div>
  )
}

export default AnalyticsHighlights
