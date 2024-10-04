import { useObSendTransaction } from '@/hooks/use-ob-send-transaction'
import { useObSound } from '@/hooks/use-ob-sound'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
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

  const { sendTransaction, isPending, error } = useObSendTransaction({
    onSuccess,
    isSwapTransaction: true,
  })

  const swap = () => {
    if (tradeData?.hasExecutionArgs) {
      sendTransaction(
        {
          to: tradeData?.routerAddr,
          data: tradeData?.routerArgs?.txdata,
          value: tradeData?.routerArgs?.value ?? 0n,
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
