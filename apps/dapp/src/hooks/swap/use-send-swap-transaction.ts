import type { Token } from '@/api/ob-api/types'
import { takeSvgScreenShot } from '@/components/token-route/sankey/sankey-helpers'
import { useSwapToasts } from '@/hooks/swap/use-swap-toasts'
import { useWaitForSwapReceipt } from '@/hooks/swap/use-wait-for-swap-receipt'
import { logger } from '@/lib/pino'
import type { Competitor, SwapReceipt } from '@/lib/types'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useCallback, useEffect } from 'react'
import { useSendTransaction } from 'wagmi'
import useEstimateGasFees from '../use-estimate-gas-prices'

type SendSwapTransactionParams = {
  onSuccess: (isNative: boolean) => void
}

export const useSendSwapTransaction = ({
  onSuccess,
}: SendSwapTransactionParams) => {
  const addSwapReceipt = useOBStore.use.addSwapReceipt()
  const setIsFrozenTradeData = useOBStore.use.setIsFrozenTradeData()

  const usersGasSpeed = useOBPersistedStore.use.gasSpeed()
  const gasFees = useEstimateGasFees(usersGasSpeed)

  const { sendTransaction, sendTransactionAsync, isPending, error } =
    useSendTransaction()

  const sendSwapTransaction = useCallback(
    async (
      vars: Parameters<typeof sendTransaction>[0],
      competitors: Competitor[] | undefined,
      fromToken: Token,
      toToken: Token,
      options: Parameters<typeof sendTransaction>[1],
    ) => {
      const swapReceipt: SwapReceipt = { competitors }

      try {
        const chartElement = document.getElementById(
          'sankey-chart-route',
        ) as HTMLDivElement | null
        swapReceipt.screenshot = await takeSvgScreenShot(chartElement)
      } catch (error) {
        swapReceipt.screenshot = undefined
        logger.error('Error taking screenshot ', error)
      }

      try {
        const hash = await sendTransactionAsync(
          {
            ...vars,
            maxPriorityFeePerGas:
              BigInt(gasFees?.maxPriorityFee ?? 0) ?? undefined,
            maxFeePerGas: gasFees?.maxFee
              ? BigInt(gasFees.maxFee) * 10n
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
    },
    [sendTransactionAsync, gasFees, addSwapReceipt],
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setIsFrozenTradeData(isPending)
  }, [isPending])

  const { isTransactionPending } = useWaitForSwapReceipt({ onSuccess })
  useSwapToasts()

  return {
    sendSwapTransaction,
    sendTransaction,
    isPending: isPending || isTransactionPending,
    error,
  }
}
