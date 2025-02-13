'use client'
import type { AnalyticsFieldFormat } from '@/app/analytics/constant'
import { formatUsd, formatWithSpaces } from '@/lib/utils'

type AnalyticsItemProps = {
  title: string
  value: number
  format: AnalyticsFieldFormat
  isMobile?: boolean
  digits?: number
}

const formatTitle = (title: string, isMobile: boolean | undefined) => {
  return isMobile ? title.replace(/Transactions?/gi, 'Txs') : title
}

export const AnalyticsItem = ({
  title,
  format,
  value,
  isMobile,
  digits = 2,
}: AnalyticsItemProps) => {
  return (
    <div
      className={`bg-[#262626] p-4 rounded-lg min-w-fit grow ${isMobile ? 'p-0!' : ''}`}
    >
      <p className="font-medium text-[10px] text-[#787878]">
        {formatTitle(title, isMobile)}
      </p>
      <p
        className={`text-primary font-medium ${isMobile ? 'text-[13px]' : 'text-[26px]'}`}
      >
        {format === 'usd'
          ? formatUsd(value, digits)
          : format === 'percent'
            ? `${(value * 100).toFixed(digits)}%`
            : formatWithSpaces(value.toFixed(digits))}
      </p>
    </div>
  )
}
