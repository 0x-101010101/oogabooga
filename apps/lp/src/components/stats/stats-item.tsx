import type React from 'react'
import { useEffect, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { usePageSize } from '@/hooks/use-page-size'
import { formatLargeNumber, formatNumber, roundAmount } from '@/lib/utils'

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
  const { isMobile } = usePageSize()
  const [animatedValue, setAnimatedValue] = useState(0)
  const finalValue = Number(roundAmount(value)) || 0

  useEffect(() => {
    if (isLoading) return

    setAnimatedValue(0)

    const duration = 1000
    const startTime = performance.now()

    const animate = (currentTime: number) => {
      const elapsedTime = currentTime - startTime

      if (elapsedTime < duration) {
        const progress = elapsedTime / duration
        const easeOutValue = 1 - (1 - progress) ** 3
        setAnimatedValue(Math.floor(easeOutValue * finalValue))
        requestAnimationFrame(animate)
      } else {
        setAnimatedValue(finalValue)
      }
    }

    requestAnimationFrame(animate)
  }, [finalValue, isLoading])

  const formattedValue = isUsd
    ? `$${
        isMobile && animatedValue > 100000
          ? formatLargeNumber(Math.floor(animatedValue))
          : formatNumber(Math.floor(animatedValue))
      }`
    : isBera
      ? `${
          isMobile && animatedValue > 100000
            ? formatLargeNumber(Math.floor(animatedValue))
            : formatNumber(Math.floor(animatedValue))
        } BERA`
      : isMobile && animatedValue > 100000
        ? formatLargeNumber(Math.floor(animatedValue))
        : formatNumber(Math.floor(animatedValue))

  return (
    <div className="flex flex-col gap justify-center text-center items-center w-full group hover:cursor-pointer">
      <p className="text-gray-200 text-[11px] font-medium  group-hover:text-white">
        {title}
      </p>
      {isLoading ? (
        <Skeleton className="h-[26px] w-[100px] bg-gray-800 mb-2" />
      ) : (
        <p className="text-[26px] lg:text-[40px] font-semibold bg-gradient-to-b from-[#FFFFFF] to-[#999999] text-transparent bg-clip-text group-hover:to-[#FFFFFF]  ">
          {formattedValue}
        </p>
      )}
    </div>
  )
}

export default StatsItem
