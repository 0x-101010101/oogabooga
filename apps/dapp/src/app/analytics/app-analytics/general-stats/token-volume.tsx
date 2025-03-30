import type { VolumeData } from '@/api/ob-api/types'
import Message from '@/components/message/message'
import ObLoader from '@/components/ob-loader/ob-loader'
import SortingHeader from '@/components/sorting-header/sorting-header'
import TokenInfo from '@/components/token-info/token-info'
import { usePageSize } from '@/hooks/use-page-size'
import type { SortingType } from '@/lib/constants'
import {
  formatLargeNumber,
  formatUsd,
  numberBigintStringValue,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useMemo, useState } from 'react'
import type { Address } from 'viem'

type TokenVolumeProps = {
  data: VolumeData | undefined
  isLoading: boolean
  isError: boolean
}

const TokenVolume = ({ data, isLoading, isError }: TokenVolumeProps) => {
  const { isMobile } = usePageSize()
  const tokenList = useOBStore.use.tokenList()

  const [curSorting24hType, setCurSorting24hType] = useState<
    SortingType | undefined
  >('desc')
  const [curSortingTotalType, setCurSortingTotalType] = useState<
    SortingType | undefined
  >(undefined)

  const tokenListAddresses = useMemo(
    () =>
      tokenList.map((token: { address: Address }) =>
        token.address.toLowerCase(),
      ),
    [tokenList],
  )

  const sortData = (a: any, b: any, key: 'last24hVolume' | 'totalVolume') => {
    const aValue = numberBigintStringValue(a[key].toString())
    const bValue = numberBigintStringValue(b[key].toString())

    return curSorting24hType === 'desc' || curSortingTotalType === 'desc'
      ? bValue - aValue
      : aValue - bValue
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const sortedData = useMemo(() => {
    if (!data) return []

    const sorted = data.filter((e) =>
      tokenListAddresses.includes(e.token.toLowerCase() as Address),
    )

    if (curSorting24hType)
      sorted.sort((a, b) => sortData(a, b, 'last24hVolume'))
    else if (curSortingTotalType)
      sorted.sort((a, b) => sortData(a, b, 'totalVolume'))

    return sorted
  }, [data, tokenListAddresses, curSortingTotalType, curSorting24hType])

  const handleSort = (column: '24h' | 'total') => {
    if (column === '24h') {
      setCurSorting24hType((prev) =>
        prev === 'desc' ? 'asc' : prev === 'asc' ? undefined : 'desc',
      )
      setCurSortingTotalType(undefined)
    } else {
      setCurSortingTotalType((prev) =>
        prev === 'desc' ? 'asc' : prev === 'asc' ? undefined : 'desc',
      )
      setCurSorting24hType(undefined)
    }
  }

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
        <div className="h-[20px] flex-1 text-right flex flex-row justify-end">
          <div onClick={() => handleSort('24h')}>
            <SortingHeader
              header="24H Volume"
              sortingType={curSorting24hType}
            />
          </div>
        </div>
        <div className="h-[20px] flex-1 text-right">
          <div onClick={() => handleSort('total')}>
            <SortingHeader
              header="Total Volume"
              sortingType={curSortingTotalType}
            />
          </div>
        </div>
      </div>

      {sortedData.map((item) => (
        <div
          key={item.token}
          className="text-[14px] flex flex-row items-center justify-between mb-4"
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
              ? `$${formatLargeNumber(numberBigintStringValue(item.last24hVolume.toString()))}`
              : formatUsd(
                  numberBigintStringValue(item.last24hVolume.toString()),
                )}
          </div>
          <div className="flex-1 text-right">
            {isMobile
              ? `$${formatLargeNumber(numberBigintStringValue(item.totalVolume.toString()))}`
              : formatUsd(numberBigintStringValue(item.totalVolume.toString()))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default TokenVolume
