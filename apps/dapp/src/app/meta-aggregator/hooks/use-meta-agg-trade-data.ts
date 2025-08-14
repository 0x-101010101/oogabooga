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
            amountIn: BigInt(metaAggTradeData.amountIn ?? 0),
            amountOutFee: BigInt(metaAggTradeData.fee ?? 0),
            assumedAmountOut: BigInt(metaAggTradeData.amountOut ?? 0),
            simulationAmountOut: BigInt(
              metaAggTradeData.simulationAmountOut ?? 0,
            ),
            gasSpent: metaAggTradeData.gas
              ? BigInt(metaAggTradeData.gas ?? 0)
              : undefined,
            hasExecutionArgs: !!metaAggTradeData.routerAddr,
            priceImpact: metaAggTradeData.priceImpact,
            routerAddr: metaAggTradeData.routerAddr as Address,
            routerArgs: {
              txdata: metaAggTradeData.calldata as Hex,
              value: BigInt(metaAggTradeData.amountIn ?? 0),
              swapTokenInfo: {
                inputAmount: BigInt(metaAggTradeData.amountIn ?? 0),
                outputMin: BigInt(metaAggTradeData.amountOut ?? 0),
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
    tradeData?.gasSpent ? BigInt(tradeData.gasSpent ?? 0) : undefined,
  )

  return {
    data: tradeData,
    gasEstimation,
  }
}
