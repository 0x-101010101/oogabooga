'use client'
import { formatUsd, formatWithSpaces } from '@/lib/utils'

type AnalyticsItemProps = {
  title: string
  value: number
  format: 'usd' | 'number'
  isMobile?: boolean
}

export const AnalyticsItem = ({
  title,
  format,
  value,
  isMobile,
}: AnalyticsItemProps) => {
  return (
    <div
      className={`bg-[#262626] p-4 rounded-lg min-w-fit flex-grow ${isMobile ? '!p-0' : ''}`}
    >
      <p className="font-medium text-[10px] text-[#787878]">{title}</p>
      <p
        className={`text-primary font-medium ${isMobile ? 'text-[13px] text-white' : 'text-[26px]'}`}
      >
        {format === 'usd'
          ? formatUsd(value, 0)
          : formatWithSpaces(value.toString())}
      </p>
    </div>
  )
}
