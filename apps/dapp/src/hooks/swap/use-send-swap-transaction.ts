import type { Token } from '@/api/ob-api/types'
import { takeSvgScreenShot } from '@/components/token-route/sankey/sankey-helpers'
import { useSwapToasts } from '@/hooks/swap/use-swap-toasts'
import { useWaitForSwapReceipt } from '@/hooks/swap/use-wait-for-swap-receipt'
import { DEFAULT_FROM_TOKEN } from '@/lib/constants'
import { logger } from '@/lib/pino'
import type { Competitor, SwapReceipt, TxSpeed } from '@/lib/types'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useCallback } from 'react'
import { parseUnits } from 'viem'
import { useSendTransaction } from 'wagmi'

type SendSwapTransactionParams = {
  onSuccess: (isNative: boolean) => void
}

export const useSendSwapTransaction = ({
  onSuccess,
}: SendSwapTransactionParams) => {
  const addSwapReceipt = useOBStore.use.addSwapReceipt()

  const { sendTransaction, sendTransactionAsync, isPending, error } =
    useSendTransaction()

  const usersGasSpeed = useOBPersistedStore.use.gasSpeed()
  const gasFees = useOBStore.use.gasFees()

  const usersFees = gasFees ? gasFees[usersGasSpeed as TxSpeed] : undefined

  const sendSwapTransaction = useCallback(
    async (
      vars: Parameters<typeof sendTransaction>[0],
      competitors: Competitor[] | undefined,
      fromToken: Token,
      toToken: Token,
      options: Parameters<typeof sendTransaction>[1],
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
            maxPriorityFeePerGas: usersFees?.maxPriorityFee
              ? parseUnits(
                  String(usersFees.maxPriorityFee),
                  DEFAULT_FROM_TOKEN.decimals,
                )
              : undefined,
            maxFeePerGas: usersFees?.maxFee
              ? parseUnits(
                  String(usersFees.maxFee),
                  DEFAULT_FROM_TOKEN.decimals,
                )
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
    [sendTransactionAsync, usersFees, addSwapReceipt],
  )

  const { isTransactionPending } = useWaitForSwapReceipt({ onSuccess })
  useSwapToasts()

  return {
    sendSwapTransaction,
    sendTransaction,
    isPending: isPending || isTransactionPending,
    error,
  }
}
