import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect } from 'react'
import type { Address, Hash } from 'viem'
import { useSendSwapTransaction } from '@/hooks/swap/use-send-swap-transaction'
import { useSwapErrorToast } from '@/hooks/swap/use-swap-error-toast'
import { useObSound } from '@/hooks/use-ob-sound'
import { logger } from '@/lib/pino'
import type { Competitor } from '@/lib/types'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'

type UseSwapProps = {
  txData?: {
    routerAddr: Address
    calldata: Hash
    value?: bigint
  }
  estimatedGasAmount: bigint | undefined
  refetchAllowance: () => void
  competitors: Competitor[]
}

export const useSwapTransaction = ({
  txData,
  competitors,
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (error) {
      logger.error('transaction error', { error })
      showSwapErrorToast(error)
    }
  }, [error])

  const swap = () => {
    if (estimatedGasAmount && txData) {
      sendSwapTransaction(
        {
          to: txData.routerAddr,
          data: txData.calldata,
          value: txData.value ?? 0n,
          gas: estimatedGasAmount,
        },
        competitors,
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
