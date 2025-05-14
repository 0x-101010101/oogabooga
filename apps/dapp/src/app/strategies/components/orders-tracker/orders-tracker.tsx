import Orders from '@/app/strategies/components/orders-tracker/orders'
import ObCard from '@/components/ob-card/ob-card'
import type { QueryObserverResult, RefetchOptions } from '@tanstack/react-query'
import type { AutomationSubscription } from 'brahma-console-kit'
import type { TwapMetadata } from '../../lib/types'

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
const OrdersTracker = ({
  tradeHistory,
  refetchTradeHistory,
  isTradeHistoryFetching,
}: TwapOrdersProps) => {
  return (
    <ObCard
      containerClasses="max-w-[410px] lg:min-w-[500px] lg:max-w-[500px] xl:min-w-[560px] xl:max-w-[560px] "
      contentClasses="border-none h-full pb-1"
      content={
        <Orders
          tradeHistory={tradeHistory}
          refetchTradeHistory={refetchTradeHistory}
          isTradeHistoryFetching={isTradeHistoryFetching}
        />
      }
    />
  )
}

export default OrdersTracker
