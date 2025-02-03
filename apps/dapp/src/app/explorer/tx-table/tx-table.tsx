import { HISTORY_TABLE_TABS } from '@/app/explorer/constant'
import { TokenAmount } from '@/app/explorer/tx-table/token-amount'
import {
  fetchSwaps,
  formatTimestamp,
  getCurrentTimezoneString,
} from '@/app/explorer/utils'
import CopyLabel from '@/components/copy-label/copy-label'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import ObLoader from '@/components/ob-loader/ob-loader'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { formatAddressString } from '@/lib/utils'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useEffect, useRef } from 'react'
import type { Hash } from 'viem'
import { useAccount } from 'wagmi'

type TxTableProps = {
  currentTab: string
  hash: Hash | undefined
}

const TxTable = ({ currentTab, hash }: TxTableProps) => {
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
    queryKey: ['routes', currentTab, hash],
    queryFn: (ctx) =>
      fetchSwaps(
        chainId ?? DEFAULT_CHAIN_ID,
        10,
        ctx.pageParam,
        currentTab === HISTORY_TABLE_TABS[1].value ? address : undefined,
        hash,
      ),
    getNextPageParam: (lastGroup) => lastGroup.nextPage,
    initialPageParam: 0,
    refetchInterval: 1000,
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
              <div className="h-[20px] flex-1">Latest swaps</div>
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
                          <>
                            <div className="flex flex-row">
                              <div className="flex-1">
                                <p className="font-medium text-[11px] text-[#787878]">
                                  Hash
                                </p>
                                <div className="flex flex-row gap-1">
                                  <p className="text-[14px] font-medium">
                                    {formatAddressString(route.txHash)}
                                  </p>
                                  <CopyLabel
                                    contentToCopy={route.txHash}
                                    copyIconSize={10}
                                    successMessage="Transaction hash copied to clipboard"
                                  />
                                  <ExplorerLink
                                    address={route.txHash}
                                    iconSize={13}
                                  />
                                </div>
                              </div>
                              {(!address ||
                                currentTab === HISTORY_TABLE_TABS[0].value) && (
                                <div className="flex-1">
                                  <p className="font-medium text-[11px] text-[#787878]">
                                    Address
                                  </p>
                                  <div className="flex flex-row gap-1">
                                    <p className="text-[14px] font-medium">
                                      {formatAddressString(route.sender)}
                                    </p>
                                    <CopyLabel
                                      contentToCopy={route.sender}
                                      copyIconSize={10}
                                      successMessage="From address copied to clipboard"
                                    />
                                    <ExplorerLink
                                      address={route.sender}
                                      iconSize={13}
                                      isAddress
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="flex flex-row">
                              <div className="flex-1">
                                <p className="font-medium text-[11px] text-[#787878]">
                                  From
                                </p>
                                <TokenAmount
                                  tokenAddress={route.inputToken}
                                  tokenAmount={route.inputAmount}
                                />
                              </div>
                              <div className="flex-1">
                                <p className="font-medium text-[11px] text-[#787878]">
                                  To
                                </p>
                                <TokenAmount
                                  tokenAddress={route.outputToken}
                                  tokenAmount={route.amountOut}
                                />
                              </div>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className={isMobile ? 'text-left' : 'flex-1'}>
                              <div className="flex flex-row gap-1">
                                <p className="text-[14px] font-medium">
                                  {formatAddressString(route.txHash)}
                                </p>
                                <CopyLabel
                                  contentToCopy={route.txHash}
                                  copyIconSize={10}
                                  successMessage="Transaction hash copied to clipboard"
                                />
                                <ExplorerLink
                                  address={route.txHash}
                                  iconSize={13}
                                />
                              </div>
                            </div>
                            {(!address ||
                              currentTab === HISTORY_TABLE_TABS[0].value) && (
                              <div
                                className={isMobile ? 'text-left' : 'flex-1'}
                              >
                                <div className="flex flex-row gap-1">
                                  <p className="text-[14px] font-medium">
                                    {formatAddressString(route.sender)}
                                  </p>
                                  <CopyLabel
                                    contentToCopy={route.sender}
                                    copyIconSize={10}
                                    successMessage="From address copied to clipboard"
                                  />
                                  <ExplorerLink
                                    address={route.sender}
                                    iconSize={13}
                                    isAddress
                                  />
                                </div>
                              </div>
                            )}
                            <div className="flex-1">
                              <TokenAmount
                                tokenAddress={route.inputToken}
                                tokenAmount={route.inputAmount}
                              />
                            </div>
                            <div className="flex-1">
                              <TokenAmount
                                tokenAddress={route.outputToken}
                                tokenAmount={route.amountOut}
                              />
                            </div>
                          </>
                        )}
                        <div className={isMobile ? '' : 'flex-1 text-right'}>
                          {isMobile && (
                            <p className="font-medium text-[11px] text-[#787878]">
                              Date
                            </p>
                          )}
                          {formatTimestamp(route.timestamp / 1000)}
                        </div>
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
