import type {
  AutomationLogResponse,
  AutomationSubscription,
} from 'brahma-console-kit'
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useState,
} from 'react'
import { getAddress } from 'viem'
import Message from '@/components/message/message'
import ObLoader from '@/components/ob-loader/ob-loader'
import { Button } from '@/components/ui/button'
import { useFetchTwapConsoleAccount } from '@/hooks/twap/use-fetch-console-account'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { useOBStore } from '@/store/store'
import { ORDER_TABLE_TABS, TWAP_PAGINATION_COUNT } from '../../lib/constants'
import {
  OrderStatus,
  type OrderStatusKey,
  type TwapMetadata,
  type UserWithdrawSchema,
} from '../../lib/types'
import AutomationRow from './automation-row'

type OrdersTableProps = {
  isLoading?: boolean
  isError?: boolean
  automations: AutomationSubscription<TwapMetadata>[] | undefined
  cancelTwapAutomation: (params: UserWithdrawSchema) => Promise<void>
  isPending: boolean
  cancellationIndex: number | null
  setCancellationIndex: Dispatch<SetStateAction<number | null>>
  currentTab: string
  isTradeHistoryFetching: boolean
}

export function calculateExpiry(
  order: AutomationSubscription<TwapMetadata>,
): string {
  const createdAtDate = new Date(order.createdAt)
  if (Number.isNaN(createdAtDate.getTime())) {
    throw new Error('Invalid createdAt date format')
  }

  const durationSeconds = Number(order.metadata.duration)
  if (Number.isNaN(durationSeconds) || durationSeconds < 0) {
    throw new Error('Invalid or missing metadata.duration')
  }

  const expiryDate = new Date(createdAtDate.getTime())

  const pad = (num: number): string => num.toString().padStart(2, '0')
  const day = pad(expiryDate.getDate())
  const month = pad(expiryDate.getMonth() + 1)
  const year = expiryDate.getFullYear().toString().slice(-2)
  const hours = pad(expiryDate.getHours())
  const minutes = pad(expiryDate.getMinutes())

  return `${day}-${month}-${year}:${hours}:${minutes}`
}

export function calculateFilledPercentage(
  order: AutomationSubscription<TwapMetadata>,
  trades: AutomationLogResponse[],
): number {
  if (order.status === 3) return 100
  const totalTrades = Number(order.metadata?.totalOrderCount) || 0
  const currentTrades = trades?.length || 0

  if (totalTrades <= 0 || currentTrades < 0) return 0

  const percentage = (currentTrades / totalTrades) * 100
  return Math.round(Math.min(Math.max(percentage, 0), 100))
}

interface GreenDotProps {
  status: OrderStatusKey
  className?: string
}

export const GreenDot: React.FC<GreenDotProps> = ({
  status,
  className = '',
}) => {
  const { isMobile } = usePageSize()
  const colors = ['grey', 'yellow', 'green', 'red']
  return (
    <div
      className={`flex gap-1 items-center justify-end text-right ${isMobile ? 'w-[20px]' : 'w-[150px]'} text-[13px] font-normal`}
    >
      {!isMobile && (
        <p className="text-[13px] font-light">{OrderStatus[status]}</p>
      )}
      <div
        className={`w-[5px] h-[5px] rounded-full bg-${colors[status - 1]}-500 ${className}`}
      />
    </div>
  )
}

const OrdersTable = ({
  automations,
  cancelTwapAutomation,
  isPending,
  cancellationIndex,
  setCancellationIndex,
  currentTab,
  isTradeHistoryFetching,
}: OrdersTableProps) => {
  const { isMobile } = usePageSize()

  const fromToken = useOBStore.use.fromToken()
  const isActiveOrdersTab = currentTab === ORDER_TABLE_TABS[0].value

  const [currentPage, setCurrentPage] = useState(1)
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null) // Track single expanded row
  const { address, chainId } = useObConfig()
  const { twapAccount } = useFetchTwapConsoleAccount(fromToken.address)

  const indexOfLastItem = currentPage * TWAP_PAGINATION_COUNT
  const indexOfFirstItem = indexOfLastItem - TWAP_PAGINATION_COUNT
  const currentItems = automations?.slice(indexOfFirstItem, indexOfLastItem)
  const totalPages = Math.ceil(
    (automations?.length ?? 0) / TWAP_PAGINATION_COUNT,
  )

  const cancelTwap = useCallback(
    (automation: AutomationSubscription<TwapMetadata>, idx: number) => {
      if (!automation || !automation.metadata) return

      const allocatedToken = getAddress(automation.metadata.sellToken)
      const targetToken = getAddress(automation.metadata.buyToken)
      setCancellationIndex(idx % TWAP_PAGINATION_COUNT)

      cancelTwapAutomation({
        chainId: chainId!,
        existingConsoleAddress: twapAccount?.consoleAddress!,
        consoleAddress: twapAccount?.consoleAddress!,
        subAccountAddress: automation.subAccountAddress,
        eoa: address!,
        allocatedToken,
        targetToken,
      })
    },
    [cancelTwapAutomation, setCancellationIndex, twapAccount, chainId, address],
  )

  const toggleRowExpansion = useCallback((id: string) => {
    setExpandedRowId((prev) => (prev === id ? null : id))
  }, [])

  if (!address) {
    return (
      <Message
        text={
          currentTab === 'active_orders'
            ? ' Connect wallet to see active orders.'
            : 'Connect wallet to see history.'
        }
      />
    )
  }

  if (!automations) return null

  if (isTradeHistoryFetching) {
    return (
      <div className="flex flex-row w-full h-full justify-center items-center">
        <ObLoader horizontal />
      </div>
    )
  }

  if (automations && !automations?.length)
    return (
      <Message
        classes="min-h-[200px]"
        text={`You currently have no ${isActiveOrdersTab ? 'active orders' : 'trade history'}`}
      />
    )

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto sankey-scrollbar pb-0">
        {!isMobile && (
          <div className="flex flex-row justify-between text-[12px] border-none h-[20px] text-[#787878] font-medium">
            <div className="h-[20px] flex-2">Token</div>
            <div className="h-[20px] flex-1 text-right flex flex-row justify-end">
              Value
            </div>
            <div
              className={`h-[20px] ${isActiveOrdersTab ? 'w-[130px]' : 'w-[150px]'} text-right`}
            >
              <div className="flex flex-row gap-1 items-center justify-end">
                <p className="m-0">
                  {' '}
                  {isActiveOrdersTab ? 'Created At' : 'Status'}
                </p>
              </div>
            </div>
            {isActiveOrdersTab && (
              <div className="h-[20px] w-[75px] text-right" />
            )}

            <div className="h-[20px] w-[25px] ml-1 text-right" />
          </div>
        )}
        {currentItems?.map((item, i) => (
          <AutomationRow
            key={item.createdAt}
            automation={item}
            isExpanded={expandedRowId === item.id} // Check if this row is expanded
            toggleExpand={toggleRowExpansion}
            cancelTwap={cancelTwap}
            index={i}
            isPending={isPending}
            cancellationIndex={cancellationIndex}
            currentTab={currentTab}
          />
        ))}
      </div>

      <div className="flex  justify-center gap-3 items-center h-[35px]">
        <Button
          variant="link"
          onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
          disabled={currentPage === 1}
          className="py-0! bg-transparent border-none text-white font-normal hover:bg-transparent!  hover:text-white hover:opacity-60 text-[10px] h-[10px]"
        >
          {'<'}
        </Button>
        <span className="inline-flex items-center h-full text-[10px]">
          {currentPage} / {totalPages}
        </span>
        <Button
          variant="link"
          onClick={() =>
            setCurrentPage((prev) => Math.min(prev + 1, totalPages))
          }
          disabled={currentPage === totalPages}
          className="py-0! bg-transparent border-none text-white font-normal hover:bg-transparent! hover:text-white hover:opacity-60 text-[10px] h-[10px]"
        >
          {'>'}
        </Button>
      </div>
    </div>
  )
}

export default OrdersTable
