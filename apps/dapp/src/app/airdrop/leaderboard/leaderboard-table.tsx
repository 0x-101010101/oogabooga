import Pagination from '@/app/airdrop/leaderboard/pagination'
import CopyLabel from '@/components/copy-label/copy-label'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import ContentLoader from '@/components/ob-loader/content-loader'
import SortingHeader from '@/components/sorting-header/sorting-header'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTgeUserRanks } from '@/hooks/use-tge-user-ranks'
import {
  formatAddressString,
  formatUsd,
  formatWithSpaces,
  roundAmount,
} from '@/lib/utils'
import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import type { Address } from 'viem'

const SIZE = 10

type LeaderboardTableProps = {
  searchQuery: string
}

const LeaderboardTable = ({ searchQuery }: LeaderboardTableProps) => {
  const { OOGA_TOKEN_DETAILS } = useObConfig()
  const [page, setPage] = useState(1)
  const { data, isFetching } = useTgeUserRanks()

  const [sortingColumn, setSortingColumn] = useState<
    'OOGA' | 'Volume' | 'Swaps'
  >('OOGA')
  const [sortingType, setSortingType] = useState<'asc' | 'desc'>('desc')

  const sortedData = useMemo(() => {
    if (!data) return []

    const sorted = [...data].sort((a, b) => {
      let aValue
      let bValue

      switch (sortingColumn) {
        case 'OOGA':
          aValue = a.totalAmount / 10 ** 18
          bValue = b.totalAmount / 10 ** 18
          break
        case 'Volume':
          aValue = a.tradeVolume
          bValue = b.tradeVolume
          break
        case 'Swaps':
          aValue = a.tradeCount
          bValue = b.tradeCount
          break
        default:
          aValue = a.tradeVolume
          bValue = b.tradeVolume
      }

      return sortingType === 'asc' ? aValue - bValue : bValue - aValue
    })

    return sorted
  }, [data, sortingColumn, sortingType])

  const filteredData = useMemo(
    () =>
      sortedData.filter((item) =>
        item.address.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
    [sortedData, searchQuery],
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setPage(1)
  }, [searchQuery])

  const currData = useMemo(() => {
    const start = (page - 1) * SIZE
    const end = start + SIZE

    return filteredData.slice(start, end)
  }, [page, filteredData])

  const handleSort = (column: 'OOGA' | 'Volume' | 'Swaps') => {
    if (sortingColumn === column) {
      setSortingType((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortingColumn(column)
      setSortingType('desc')
    }
  }

  if (isFetching) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full min-h-[400px]">
        <ContentLoader />
      </div>
    )
  }

  return (
    <div className="flex flex-col items-start w-full">
      <div className="flex flex-col overflow-y-scroll w-full">
        <div className="flex flex-row justify-between text-[12px] border-none h-[20px] text-[#787878] font-medium mb-2">
          <div className="h-[20px] w-[30px] ">#</div>
          <div className="h-[20px] w-[120px]">Address</div>
          <div
            className="h-[20px] flex-1 text-right"
            onClick={() => handleSort('OOGA')}
          >
            <SortingHeader
              header="OOGA"
              sortingType={sortingColumn === 'OOGA' ? sortingType : undefined}
            />
          </div>
          <div
            className="h-[20px] w-[140px] text-right flex flex-row justify-end"
            onClick={() => handleSort('Volume')}
          >
            <SortingHeader
              header="Volume"
              sortingType={sortingColumn === 'Volume' ? sortingType : undefined}
            />
          </div>
          <div
            className="h-[20px] w-[80px] text-right "
            onClick={() => handleSort('Swaps')}
          >
            <SortingHeader
              header="Swaps"
              sortingType={sortingColumn === 'Swaps' ? sortingType : undefined}
            />
          </div>
        </div>

        {currData.map((item, i) => (
          <div
            key={item.address}
            className="text-[14px] flex flex-row items-center justify-between mb-4"
          >
            <div className="w-[30px] text-[#787878] text-[10px]">
              {i + 1 + SIZE * (page - 1)}
            </div>
            <div className="w-[120px]">
              <div className="flex flex-row gap-1 items-baseline">
                <p className="text-[13px] font-medium">
                  {formatAddressString(item.address as Address)}
                </p>
                <CopyLabel
                  contentToCopy={item.address}
                  copyIconSize={10}
                  successMessage="Wallet address copied to clipboard"
                />
                <ExplorerLink
                  isAddress
                  address={item.address as Address}
                  iconSize={13}
                />
              </div>
            </div>

            <div className="text-right flex-1">
              <div className="flex flex-row gap-1 items-center justify-end">
                <p>
                  {formatWithSpaces(
                    String(roundAmount(item.totalAmount / 10 ** 18, 2)),
                  )}
                </p>
                <Image
                  src={OOGA_TOKEN_DETAILS.tokenURI!}
                  alt="Ooga booga!"
                  width={16}
                  height={16}
                />
              </div>
            </div>
            <div className=" w-[140px] text-right">
              {formatUsd(item.tradeVolume, 0)}
            </div>
            <div className=" text-right w-[80px]">
              {formatWithSpaces(String(item.tradeCount))}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t w-full py-2 pt-3" />

      <Pagination
        page={page}
        onPageChange={setPage}
        totalPages={Math.ceil(filteredData.length / SIZE)}
      />
    </div>
  )
}

export default LeaderboardTable
