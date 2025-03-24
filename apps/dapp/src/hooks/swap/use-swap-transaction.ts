import { useSendSwapTransaction } from '@/hooks/swap/use-send-swap-transaction'
import { useSwapErrorToast } from '@/hooks/swap/use-swap-error-toast'
import { useObSound } from '@/hooks/use-ob-sound'
import { logger } from '@/lib/pino'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect } from 'react'
import type { TradeData } from '../trade-data/use-trade-data'

type UseSwapProps = {
  tradeData?: TradeData
  estimatedGasAmount: bigint | undefined
  refetchAllowance: () => void
}

export const useSwapTransaction = ({
  tradeData,
  estimatedGasAmount,
  refetchAllowance,
}: UseSwapProps) => {
  const queryClient = useQueryClient()
  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const isConcurrentTransactionsMode =
    useOBPersistedStore.use.concurrentTransactionsMode()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const onSuccess = useCallback(
    (isNative: boolean) => {
      queryClient.invalidateQueries({ queryKey: ['balance'] })
      queryClient.invalidateQueries({ queryKey: ['TradeDataQueryKey'] })

      if (!isNative) {
        refetchAllowance()
      }

      setConfettiVisible(true)
      playOogaBooga()
    },
    [queryClient, playOogaBooga, isConcurrentTransactionsMode],
  )

  const { sendSwapTransaction, isPending, error } = useSendSwapTransaction({
    onSuccess,
  })

  const { showSwapErrorToast } = useSwapErrorToast()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (error) {
      logger.error('transaction error', { error })
      showSwapErrorToast(error)
    }
  }, [error])

  const swap = () => {
    if (estimatedGasAmount && tradeData?.hasExecutionArgs) {
      // Add extra 10% of gas to the transaction to prevent it from failing
      // Odd behaviour not sure why gas deviates on berachain
      sendSwapTransaction(
        {
          to: tradeData.routerAddr,
          data: tradeData.routerArgs?.txdata,
          value: tradeData.routerArgs?.value ?? 0n,
          gas: estimatedGasAmount,
        },
        tradeData?.competitors,
        fromToken,
        toToken,
        {},
      )
    }
  }

  return {
    swap,
    isPending,
    error,
  }
}
