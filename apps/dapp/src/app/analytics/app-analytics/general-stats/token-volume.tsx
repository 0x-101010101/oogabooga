import type { VolumeData } from '@/api/ob-api/types'
import Message from '@/components/message/message'
import ObLoader from '@/components/ob-loader/ob-loader'
import TokenInfo from '@/components/token-info/token-info'
import { usePageSize } from '@/hooks/use-page-size'
import {
  formatLargeNumber,
  formatUsd,
  numberBigintStringValue,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useMemo } from 'react'
import type { Address } from 'viem'

type TokenVolumeProps = {
  data: VolumeData | undefined
  isLoading: boolean
  isError: boolean
}

const TokenVolume = ({ data, isLoading, isError }: TokenVolumeProps) => {
  const { isMobile } = usePageSize()
  const tokenList = useOBStore.use.tokenList()

  const tokenListAddresses = useMemo(() => {
    return tokenList.map((token: { address: Address }) =>
      token.address.toLowerCase(),
    )
  }, [tokenList])

  const sortedData = useMemo(() => {
    if (!data) return []

    return [...data]
      .sort(
        (a, b) =>
          numberBigintStringValue(b.totalVolume.toString()) -
          numberBigintStringValue(a.totalVolume.toString()),
      )
      .filter((e) =>
        tokenListAddresses.includes(e.token.toLowerCase() as Address),
      )
  }, [data, tokenListAddresses])

  if (isLoading)
    return (
      <div className="flex flex-row w-full h-full justify-center items-center">
        <ObLoader horizontal />
      </div>
    )

  if (!sortedData || isError)
    return <Message text="Stats currently being updated" />

  return (
    <div className="flex flex-col overflow-y-scroll w-full">
      <div className="flex flex-row justify-between text-[12px] border-none h-[20px] text-[#787878] font-medium mb-2">
        <div className="h-[20px] flex-1">Token</div>
        <div className="h-[20px] flex-1 text-right">24H Volume </div>
        <div className="h-[20px] flex-1 text-right">Total Volume </div>
      </div>

      {sortedData.map((item) => (
        <div
          key={item.token}
          className="text-[14px] flex  flex-row items-center justify-between mb-4"
        >
          <div className="flex-1">
            {item.token ? (
              <TokenInfo address={item.token as Address} />
            ) : (
              'Unknown token'
            )}
          </div>
          <div className="flex-1 text-right">
            {isMobile
              ? `$${formatLargeNumber(
                  numberBigintStringValue(item.last24hVolume.toString()),
                )}`
              : formatUsd(
                  numberBigintStringValue(item.last24hVolume.toString()),
                )}
          </div>
          <div className="flex-1 text-right">
            {isMobile
              ? `$${formatLargeNumber(
                  numberBigintStringValue(item.totalVolume.toString()),
                )}`
              : formatUsd(numberBigintStringValue(item.totalVolume.toString()))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default TokenVolume
