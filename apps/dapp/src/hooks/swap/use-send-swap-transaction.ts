import type { Token } from '@/api/ob-api/types'
import { takeSvgScreenShot } from '@/components/token-route/sankey/sankey-helpers'
import { useSwapToasts } from '@/hooks/swap/use-swap-toasts'
import { useWaitForSwapReceipt } from '@/hooks/swap/use-wait-for-swap-receipt'
import { logger } from '@/lib/pino'
import type { Competitor, SwapReceipt } from '@/lib/types'
import { useOBStore } from '@/store/store'
import { useEstimateFeesPerGas, useSendTransaction } from 'wagmi'

type SendSwapTransactionParams = {
  onSuccess: (isNative: boolean) => void
}

export const useSendSwapTransaction = ({
  onSuccess,
}: SendSwapTransactionParams) => {
  const addSwapReceipt = useOBStore.use.addSwapReceipt()

  const { sendTransaction, sendTransactionAsync, isPending, error } =
    useSendTransaction()
  const { data: priorityFees } = useEstimateFeesPerGas()

  const sendSwapTransaction: (
    vars: Parameters<typeof sendTransaction>[0],
    competitors: Competitor[] | undefined,
    fromToken: Token,
    toToken: Token,
    options: Parameters<typeof sendTransaction>[1],
  ) => Promise<void> = async (
    vars,
    competitors,
    fromToken,
    toToken,
    options,
  ) => {
    try {
      const swapReceipt: SwapReceipt = { competitors }

      const chartElement = document.getElementById(
        'sankey-chart-route',
      ) as HTMLDivElement | null

      swapReceipt.screenshot = await takeSvgScreenShot(chartElement)

      const hash = await sendTransactionAsync(
        {
          ...vars,
          maxPriorityFeePerGas: priorityFees
            ? (priorityFees.maxPriorityFeePerGas * 15n) / 10n
            : undefined,
          maxFeePerGas: priorityFees
            ? (priorityFees.maxFeePerGas * 15n) / 10n
            : undefined,
        },
        options,
      )

      if (hash) {
        swapReceipt.hash = hash
        swapReceipt.toToken = toToken
        swapReceipt.fromToken = fromToken
        addSwapReceipt(swapReceipt)
      }
    } catch (error) {
      logger.error('Error sending transaction ', error)
    }
  }

  const { isTransactionPending } = useWaitForSwapReceipt({ onSuccess })
  useSwapToasts()

  return {
    sendSwapTransaction,
    sendTransaction,
    isPending: isPending || isTransactionPending,
    error,
  }
}
