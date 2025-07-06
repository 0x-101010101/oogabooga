import type React from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber, roundAmount } from '@/lib/utils'

interface StatsItemProps {
  title: string
  value?: number | string
  isLoading: boolean
  isUsd?: boolean
  isBera?: boolean
}

const StatsItem: React.FC<StatsItemProps> = ({
  title,
  value,
  isLoading,
  isUsd,
  isBera,
}) => {
  return (
    <div className="flex flex-col gap-1 justify-center text-center items-center">
      <p className="font-medium text-xs text-maingray opacity-60 2xl:text-base">
        {title}
      </p>
      {isLoading ? (
        <Skeleton className="h-[36px] w-[100px] bg-[#f5c2422e]" />
      ) : (
        <p className="text-3xl font-semibold text-accent-foreground 2xl:text-4xl">
          {isUsd
            ? `$${formatNumber(Number(roundAmount(value)))}`
            : isBera
              ? `${formatNumber(Number(roundAmount(value)))} BERA`
              : formatNumber(Number(roundAmount(value)))}
        </p>
      )}
    </div>
  )
}

export default StatsItem
