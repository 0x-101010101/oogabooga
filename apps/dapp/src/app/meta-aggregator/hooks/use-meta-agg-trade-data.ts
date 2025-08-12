import { useMemo } from 'react'
import type { Address, Hex } from 'viem'
import { useEstimateGasCost } from '@/hooks/use-estimate-gas-cost'
import { useOBStore } from '@/store/store'

export type MetaAggTradeData = ReturnType<typeof useMetaAggTradeData>['data']

export const useMetaAggTradeData = () => {
  const selectedAggregator = useOBStore.use.selectedAggregatorId()
  const aggregatorsQuote = useOBStore.use.aggregatorsQuote()
  const toToken = useOBStore.use.toToken()
  const fromToken = useOBStore.use.fromToken()

  const metaAggTradeData = useMemo(
    () =>
      selectedAggregator && aggregatorsQuote
        ? aggregatorsQuote[selectedAggregator]?.quote
        : undefined,
    [selectedAggregator, aggregatorsQuote],
  )

  const tradeData = useMemo(
    () =>
      metaAggTradeData
        ? {
            amountIn: BigInt(metaAggTradeData.amountIn),
            amountOutFee: BigInt(metaAggTradeData.fee),
            assumedAmountOut: BigInt(metaAggTradeData.amountOut),
            gasSpent: metaAggTradeData.gas
              ? BigInt(metaAggTradeData.gas)
              : undefined,
            hasExecutionArgs: !!metaAggTradeData.routerAddr,
            priceImpact: metaAggTradeData.priceImpact,
            routerAddr: metaAggTradeData.routerAddr as Address,
            routerArgs: {
              txdata: metaAggTradeData.calldata as Hex,
              value: BigInt(metaAggTradeData.amountIn),
              swapTokenInfo: {
                inputAmount: BigInt(metaAggTradeData.amountIn),
                outputMin: BigInt(metaAggTradeData.amountOut),
                inputToken: fromToken.address as Address,
              },
            },
            status: metaAggTradeData.status as string,
            swapPrice: metaAggTradeData.amountIn
              ? Number(metaAggTradeData.amountOut) /
                Number(metaAggTradeData.amountIn)
              : undefined,
            toToken: toToken.address,
          }
        : undefined,
    [metaAggTradeData, fromToken.address, toToken.address],
  )

  const gasEstimation = useEstimateGasCost(
    tradeData?.gasSpent ? BigInt(tradeData.gasSpent) : undefined,
  )

  return {
    data: tradeData,
    gasEstimation,
  }
}
