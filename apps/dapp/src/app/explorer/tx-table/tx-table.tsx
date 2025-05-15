import { HISTORY_TABLE_TABS } from '@/app/explorer/constant'
import TxTableMobileRow from '@/app/explorer/tx-table/tx-table-mobile-row'
import TxTableRow from '@/app/explorer/tx-table/tx-table-row'
import { fetchSwaps, getCurrentTimezoneString } from '@/app/explorer/utils'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import ObLoader from '@/components/ob-loader/ob-loader'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useEffect, useRef } from 'react'
import type { Address, Hash } from 'viem'
import { useAccount } from 'wagmi'

type TxTableProps = {
  currentTab: string
  hash: Hash | undefined
  filterToken: string
}

const TxTable = ({ currentTab, hash, filterToken }: TxTableProps) => {
  const { address } = useAccount()

  const { isMobile } = usePageSize()
  const { chainId } = useObConfig()

  const {
    status,
    data,
    isFetchingNextPage,
    isLoading,
    fetchNextPage,
    hasNextPage,
  } = useInfiniteQuery({
    queryKey: ['routes', currentTab, hash, filterToken, address],
    queryFn: (ctx) =>
      fetchSwaps(
        chainId ?? DEFAULT_CHAIN_ID,
        10,
        ctx.pageParam,
        currentTab === HISTORY_TABLE_TABS[1].value ? address : undefined,
        hash,
        filterToken === '' ? undefined : (filterToken as Address),
      ),
    getNextPageParam: (lastGroup) => lastGroup.nextPage,
    initialPageParam: 0,
    // refetchInterval: 1000,
  })

  const allRows = data ? data.pages.flatMap((d) => d.rows) : []

  const parentRef = useRef<HTMLDivElement>(null)

  const rowVirtualizer = useVirtualizer({
    count: hasNextPage ? allRows.length + 1 : allRows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => (isMobile ? 170 : 72),
    overscan: 3,
    measureElement: (element) => {
      // @ts-ignore
      element.style.height = `${isMobile ? 170 : 72}px`
      return element.clientHeight
    },
  })

  //biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    const [lastItem] = [...rowVirtualizer.getVirtualItems()].reverse()

    if (!lastItem) {
      return
    }

    if (
      lastItem.index >= allRows.length - 1 &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage()
    }
  }, [
    hasNextPage,
    fetchNextPage,
    allRows.length,
    isFetchingNextPage,
    rowVirtualizer.getVirtualItems(),
  ])

  if (currentTab === HISTORY_TABLE_TABS[1].value && !address) {
    return (
      <div className="flex flex-col h-full w-full justify-center items-center gap-2">
        <p className="text-[#787878]">
          Please connect your wallet to see your history.
        </p>
        <ObConnectButton />
      </div>
    )
  }

  return (
    <>
      {status === 'pending' || isLoading ? (
        <div className="flex flex-row w-full h-full justify-center items-center">
          <ObLoader />
        </div>
      ) : (
        <div className="flex flex-col">
          {!isMobile && (
            <div className="flex flex-row justify-between text-[12px] border-none h-[20px] text-[#787878] font-medium">
              <div className="h-[20px] flex-1">Hash</div>
              {(!address || currentTab === HISTORY_TABLE_TABS[0].value) && (
                <div className="h-[20px] flex-1">From address</div>
              )}
              <div className="h-[20px] flex-1">From </div>
              <div className="h-[20px] flex-1">To </div>
              <div className="h-[20px] flex-1 text-right pr-[50px]!">
                Date {getCurrentTimezoneString()}
              </div>
            </div>
          )}

          <div
            ref={parentRef}
            className="List flex w-full pr-8"
            style={{ height: `56vh`, width: `100%`, overflow: 'auto' }}
          >
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const isLoaderRow = virtualRow.index > allRows.length - 1
                const route = allRows[virtualRow.index]

                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    ref={rowVirtualizer.measureElement}
                    className={`text-[14px] h-[20px] flex ${isMobile ? 'flex-col items-left py-2 pb-3 border-b border-[#404040]' : 'flex-row items-center'} justify-between `}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    {isLoaderRow ? (
                      hasNextPage ? (
                        'Loading more...'
                      ) : null
                    ) : (
                      <>
                        {isMobile ? (
                          <TxTableMobileRow
                            route={route}
                            address={address}
                            currentTab={currentTab}
                          />
                        ) : (
                          <TxTableRow
                            route={route}
                            address={address}
                            currentTab={currentTab}
                            isMobile={isMobile}
                          />
                        )}
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default TxTable
