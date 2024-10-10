import { useObSendTransaction } from '@/hooks/use-ob-send-transaction'
import { useObSound } from '@/hooks/use-ob-sound'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useEstimateGas } from 'wagmi'
import type { TradeData } from './use-trade-data'

type UseSwapProps = {
  tradeData?: TradeData
}

export const useSwapTransaction = ({ tradeData }: UseSwapProps) => {
  const queryClient = useQueryClient()
  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const onSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['balance'] })
    queryClient.invalidateQueries({ queryKey: ['TradeDataQueryKey'] })
    queryClient.invalidateQueries({ queryKey: ['simulateContract'] })
    setConfettiVisible(true)
    playOogaBooga()
  }, [queryClient, playOogaBooga])

  const result = useEstimateGas(
    tradeData?.hasExecutionArgs
      ? {
          to: tradeData?.routerAddr,
          data: tradeData?.routerArgs?.txdata,
          value: tradeData?.routerArgs?.value ?? 0n,
        }
      : {},
  )

  const { sendTransaction, isPending, error } = useObSendTransaction({
    onSuccess,
    isSwapTransaction: true,
  })

  const swap = () => {
    if (result.data && tradeData?.hasExecutionArgs) {
      // Add extra 10% of gas to the transaction to prevent it from failing
      // Odd behaviour not sure why gas deviates on berachain
      sendTransaction(
        {
          to: tradeData.routerAddr,
          data: tradeData.routerArgs?.txdata,
          value: tradeData.routerArgs?.value ?? 0n,
          gas: result.data + (result.data * 11n) / 10n,
        },
        tradeData?.competitors,
        {},
      )
    }
  }

  return {
    swap,
    isPending,
    error,
    isTransactionPreparing: result.isFetching,
  }
}
