import { useObSendTransaction } from '@/hooks/use-ob-send-transaction'
import { useObSound } from '@/hooks/use-ob-sound'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import type { TradeData } from './use-trade-data'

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
    [queryClient, playOogaBooga],
  )

  const { sendSwapTransaction, isPending, error } = useObSendTransaction({
    onSuccess: () => onSuccess(fromToken.isNative),
    isSwapTransaction: true,
  })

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
