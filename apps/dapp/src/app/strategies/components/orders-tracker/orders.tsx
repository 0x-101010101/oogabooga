import OrdersTable from '@/app/strategies/components/orders-tracker/orders-table'
import { ORDER_TABLE_TABS } from '@/app/strategies/lib/constants'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { useFetchCancelTwapData } from '@/hooks/twap/use-fetch-cancel-twap-data'
import { useIndexTwapTransaction } from '@/hooks/twap/use-index-twapTransaction'
import { useObSendTransaction } from '@/hooks/use-ob-send-transaction'
import type { QueryObserverResult, RefetchOptions } from '@tanstack/react-query'
import type { AutomationSubscription } from 'brahma-console-kit'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Hex } from 'viem'
import type { TwapMetadata, UserWithdrawSchema } from '../../lib/types'

type TwapOrdersProps = {
  tradeHistory:
    | {
        automations: AutomationSubscription<TwapMetadata>[]
      }
    | undefined
  refetchTradeHistory: (options?: RefetchOptions) => Promise<
    QueryObserverResult<
      | {
          automations: AutomationSubscription[]
        }
      | undefined,
      Error
    >
  >
  isTradeHistoryFetching: boolean
}

const Orders = ({
  tradeHistory,
  refetchTradeHistory,
  isTradeHistoryFetching,
}: TwapOrdersProps) => {
  const [txHash, setTxHash] = useState<any>(null)
  const [currentTab, setCurrentTab] = useState(ORDER_TABLE_TABS[0].value)
  const [pendingCancellation, setPendingCancellation] = useState(false)
  const [cancellationIndex, setCancellationIndex] = useState<number | null>(
    null,
  )
  const { mutateAsync: getTwapWithdrawData } = useFetchCancelTwapData()
  const { sendTransactionAsync, isPending } = useObSendTransaction({
    onError: () => {
      resetCancellationState()
    },
    successMessage: 'TWAP cancelled',
  })

  useIndexTwapTransaction(txHash, !isPending, () => {
    setTxHash(null)
    setTimeout(async () => {
      await refetchTradeHistory()
      resetCancellationState()
    }, 250)
  })

  const resetCancellationState = useCallback(() => {
    setCancellationIndex(null)
    setPendingCancellation(false)
  }, [])

  const cancelTwapAutomation = useCallback(
    async (params: UserWithdrawSchema) => {
      const calcellationMetadata = await getTwapWithdrawData(
        params,
        Number(params.chainId) as any,
      )

      if (!calcellationMetadata) return

      const txHash = await sendTransactionAsync({
        ...calcellationMetadata,
        data: calcellationMetadata.data as Hex,
        value: 0n,
      })

      setTxHash(txHash)
    },
    [sendTransactionAsync, getTwapWithdrawData],
  )

  const tradeHistoryFormatted = useMemo(() => {
    if (!tradeHistory) return undefined

    return tradeHistory.automations
      .filter((data) => {
        const hasNonZeroAmount = data.metadata.totalAmountIn !== '0'
        const isMatchingTab =
          currentTab === 'active_orders' ? data.status === 2 : data.status !== 2
        return hasNonZeroAmount && isMatchingTab
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime()
        const dateB = new Date(b.createdAt).getTime()
        return dateB - dateA
      })
  }, [tradeHistory, currentTab])

  useEffect(() => {
    if (isPending) setPendingCancellation(true)
  }, [isPending])

  return (
    <div className="flex flex-col gap-2 flex-grow h-full py-3 pb-0">
      <ObTabs
        activeTab={currentTab}
        tabs={ORDER_TABLE_TABS}
        handleTabChange={setCurrentTab}
        containerClasses="border-none bg-black w-fit-content w-[265px]"
        buttonClasses="min-h-[26px] text-[13px] leading-[26px]"
        nameClasses="text-[13px] font-medium"
        showTwap
      />

      <OrdersTable
        automations={tradeHistoryFormatted}
        cancelTwapAutomation={cancelTwapAutomation}
        isPending={pendingCancellation}
        cancellationIndex={cancellationIndex}
        setCancellationIndex={setCancellationIndex}
        currentTab={currentTab}
        isTradeHistoryFetching={isTradeHistoryFetching}
      />
    </div>
  )
}

export default Orders
