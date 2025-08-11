import { useMemo } from 'react'
import { zeroAddress } from 'viem'
import { useAccount } from 'wagmi'
import type { MetaAggTradeData } from '@/app/meta-aggregator/hooks/use-meta-agg-trade-data'
import { useAllowance } from '@/hooks/use-allowance'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { HIGH_PRICE_IMPACT_VALUE } from '@/lib/constants/constants'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useSwapTransaction } from './swap/use-swap-transaction'
import type { TradeData } from './trade-data/use-trade-data'

type UseSwapProps = {
  obTradeData?: TradeData
  metaAggTradeData?: MetaAggTradeData
  estimatedGasAmount: bigint | undefined
}

export const useSwap = ({
  obTradeData,
  metaAggTradeData,
  estimatedGasAmount,
}: UseSwapProps) => {
  const fromToken = useOBStore.use.fromToken()
  const isConcurrentTransactionsMode =
    useOBPersistedStore.use.concurrentTransactionsMode()

  const { chainId } = useAccount()

  const tradeData = useMemo(
    () => obTradeData ?? metaAggTradeData,
    [obTradeData, metaAggTradeData],
  )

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

  const txData = useMemo(() => {
    if (!tradeData?.hasExecutionArgs) return undefined

    return {
      routerAddr: tradeData.routerAddr,
      calldata: tradeData.routerArgs.txdata,
      value:
        tradeData.routerArgs.swapTokenInfo.inputToken === zeroAddress
          ? tradeData.routerArgs.swapTokenInfo.inputAmount
          : undefined,
    }
  }, [tradeData])

  const {
    swap,
    isPending: isSwapTransactionPending,
    error: transactionError,
  } = useSwapTransaction({
    txData,
    competitors: obTradeData?.competitors ?? [],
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
      (tradeData?.hasExecutionArgs &&
        tradeData.routerArgs?.swapTokenInfo?.inputToken === zeroAddress)
    ) {
      swap()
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
    isSufficientAllowance,
    disableSwapButton,
    isPending,
    error,
    isAskForAllowancePending,
    isAllowanceFetching,
  }
}
