'use client'
import { FIELD_NAMES } from '@/app/analytics/constant'
import { AnalyticsItem } from '@/app/analytics/general-stats/highlights/analytics-item'
import ObCard from '@/components/ob-card/ob-card'
import { usePageSize } from '@/hooks/use-page-size'

type AnalyticsHighlightsProps = {
  data: Record<string, number>
}

const AnalyticsHighlights = ({ data }: AnalyticsHighlightsProps) => {
  const { isMobile } = usePageSize()

  if (!data) return null

  if (isMobile) {
    return (
      <ObCard
        containerClasses="flex flex-col flex-1  w-full  m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden"
        contentClasses="!p-2 border-none flex-grow"
        content={
          <div
            className={`flex flex-row justify-between ${isMobile ? 'gap-2 p-1' : 'gap-4'} flex-wrap`}
          >
            {Object.keys(data).map((item) => (
              <AnalyticsItem
                title={FIELD_NAMES[item].label}
                value={data[item as keyof typeof data]}
                format={FIELD_NAMES[item].format}
                key={item}
                isMobile={isMobile}
              />
            ))}
          </div>
        }
      />
    )
  }

  return (
    <div className="flex flex-row justify-between gap-4 flex-wrap">
      {Object.keys(data).map((item) => (
        <AnalyticsItem
          title={FIELD_NAMES[item].label}
          value={data[item as keyof typeof data]}
          format={FIELD_NAMES[item].format}
          key={item}
        />
      ))}
    </div>
  )
}

export default AnalyticsHighlights
