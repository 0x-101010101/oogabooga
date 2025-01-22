import { useAllowance } from '@/hooks/use-allowance'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { HIGH_PRICE_IMPACT_VALUE } from '@/lib/constants'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useMemo } from 'react'
import { zeroAddress } from 'viem'
import { useAccount } from 'wagmi'
import { useSwapTransaction } from './swap/use-swap-transaction'
import type { TradeData } from './use-trade-data'

type UseSwapProps = {
  tradeData?: TradeData
  estimatedGasAmount: bigint | undefined
  isTradingCompetition?: boolean
}

export const useSwap = ({
  tradeData,
  estimatedGasAmount,
  isTradingCompetition,
}: UseSwapProps) => {
  const fromToken = useOBStore.use.fromToken()
  const isConcurrentTransactionsMode =
    useOBPersistedStore.use.concurrentTransactionsMode()

  const { chainId } = useAccount()

  const swapForm = useSwapFormContext()
  const isAgreedWithHighPriceImpact = swapForm.watch(
    'isAgreedWithHighPriceImpact',
  )

  const isHighPriceImpact = useMemo(
    () => Number(tradeData?.priceImpact) > HIGH_PRICE_IMPACT_VALUE,
    [tradeData],
  )

  const {
    requestAllowance,
    isPending: isAskForAllowancePending,
    isSufficientAllowance,
    error: allowanceError,
    isAllowanceFetching,
    refetchAllowance,
  } = useAllowance({
    token: fromToken,
    contractAddress: tradeData?.hasExecutionArgs
      ? tradeData.routerAddr
      : undefined,
    amount: tradeData?.hasExecutionArgs
      ? (tradeData.routerArgs.swapTokenInfo.inputAmount ?? 0n)
      : 0n,
    enabled: !!chainId,
  })

  const {
    swap,
    isPending: isSwapTransactionPending,
    error: transactionError,
  } = useSwapTransaction({
    tradeData,
    estimatedGasAmount,
    refetchAllowance,
  })

  const disableSwapButton = useMemo(
    () => isHighPriceImpact && !isAgreedWithHighPriceImpact,
    [isHighPriceImpact, isAgreedWithHighPriceImpact],
  )

  const handleSwap = async () => {
    if (
      isSufficientAllowance ||
      isTradingCompetition ||
      (tradeData?.hasExecutionArgs &&
        tradeData.routerArgs?.swapTokenInfo?.inputToken === zeroAddress)
    ) {
      swap(!!isTradingCompetition)
    } else {
      requestAllowance()
    }
  }

  const isPending =
    isAskForAllowancePending ||
    (!isConcurrentTransactionsMode && isSwapTransactionPending)
  const error = transactionError ?? allowanceError

  return {
    handleSwap,
    isSufficientAllowance: isTradingCompetition ? true : isSufficientAllowance,
    disableSwapButton,
    isPending,
    error,
    isAskForAllowancePending,
    isAllowanceFetching,
  }
}
