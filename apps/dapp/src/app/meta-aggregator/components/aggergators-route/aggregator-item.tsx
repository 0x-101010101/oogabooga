import { Fuel } from 'lucide-react'
import Image from 'next/image'
import { useAccount } from 'wagmi'
import type { Token } from '@/api/ob-api/types'
import type { AggregatorRoute } from '@/app/meta-aggregator/types'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn, formatWithSpaces } from '@/lib/utils'

type AggregatorItemProps = {
  aggregator: AggregatorRoute
  isSelected: boolean
  toToken: Token
  onSelect: (aggregator: AggregatorRoute) => void
  isBestRoute: boolean
  isFetching: boolean
}

const OOGA_BOOGA_ID = 'oogabooga'

const AggregatorItem = ({
  aggregator,
  isSelected,
  toToken,
  onSelect,
  isBestRoute,
  isFetching,
}: AggregatorItemProps) => {
  const isOogaBooga = aggregator.id.toLowerCase() === OOGA_BOOGA_ID

  // Create combined loading state similar to TradeInfo
  const isRefreshing = isFetching

  const { address } = useAccount()

  return (
    <div
      className={cn(
        isOogaBooga &&
          'p-px rounded-lg bg-gradient-to-r hover:from-[#188f80] hover:via-[#188f80] hover:to-[#188f80]',
        isOogaBooga && isSelected && !isRefreshing
          ? 'from-[#5E9A8C] via-[#141414] to-[#5E9A8C]'
          : isOogaBooga && 'from-transparent via-transparent to-transparent',
      )}
    >
      <Card
        className={cn(
          'relative px-3 py-2 cursor-pointer flex flex-col gap-2.5 hover:shadow-xl hover:shadow-[#188f80]/20',
          !isOogaBooga && 'bg-[#36393D] hover:bg-[#3A3E42]',
          isOogaBooga
            ? 'border-0 rounded-lg'
            : isSelected && !isRefreshing
              ? 'border border-[#188f80]'
              : 'border border-[#37393d] hover:border-[#188f80]',
          isRefreshing && 'pointer-events-none',
        )}
        style={
          isOogaBooga
            ? {
                background:
                  'url(/meta-bera-bg.png) no-repeat center center / cover',
              }
            : undefined
        }
        onClick={() => !isRefreshing && onSelect(aggregator)}
      >
        <div className="flex items-center justify-between w-full ">
          <div className="flex items-center space-x-3 w-full">
            <div className="w-full">
              <div className="flex flex-row items-center justify-between w-full">
                <div className="flex flex-row gap-2 items-center ">
                  <span className="text-[13px] text-[#9DA7B5] group-hover:text-[#A8EDB0]">
                    via
                  </span>
                  <Image
                    src={aggregator.logo}
                    alt="Aggregator Logo"
                    height={aggregator.logoHeight}
                    width={aggregator.logoWidth}
                    className="inline-block"
                  />
                  {aggregator.multiplier && (
                    <span className="text-[10px] bg-[#4E545B] px-2 py-1 rounded text-[#ADCFCE] hover:bg-[#5A616A] hover:text-[#B8DDD8]">
                      {aggregator.multiplier}
                    </span>
                  )}
                </div>
                {isBestRoute && !isRefreshing && (
                  <span className="text-[10px] bg-[#47554E] text-[#A8EDB0] px-2 py-1 rounded hover:bg-[#52614A] hover:text-[#B8F0BB] hover:shadow-sm">
                    Best Route
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {isOogaBooga && (
          <Image
            className="absolute left-1/2 top-1"
            src="/bera-meta.png"
            alt="Bera meta logo"
            width={70}
            height={70}
          />
        )}

        <div className="flex flex-row justify-between items-end gap-6">
          <div className="flex flex-row items-center space-x-1 mt-1">
            <div>
              <TokenAvatar tokenImageUrl={toToken.tokenURI} size={16} />
            </div>
            {isRefreshing ? (
              <Skeleton className="h-[20px] w-[100px] mt-[2px]" />
            ) : (
              <span className="text-[15px] font-semibold ">
                {formatWithSpaces(
                  address
                    ? aggregator.simulationAmountOut
                    : aggregator.outputAmount,
                )}{' '}
                {toToken.symbol}
              </span>
            )}
          </div>
          <div className="flex flex-col items-end space-y-1">
            <div className="flex items-center space-x-2 text-xs text-gray-500">
              <div className="flex items-center space-x-1 text-[#9DA7B5] text-[10px] ">
                {isRefreshing ? (
                  <Skeleton className="h-[12px] w-[40px]" />
                ) : (
                  aggregator.priceImpact
                )}
              </div>
              <div className="flex items-center space-x-1 text-[#9DA7B5] text-[10px]">
                <Fuel className="w-2 h-2" />
                {isRefreshing ? (
                  <Skeleton className="h-[12px] w-[35px]" />
                ) : (
                  <span>{aggregator.gasFee}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

export default AggregatorItem
