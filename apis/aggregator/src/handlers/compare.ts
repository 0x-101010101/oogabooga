import {
  isSuccessfulQuote,
  type SuccessfulQuote,
  type SwapQuoteResponse,
} from '@oogabooga/aggregator/types'
import type { Safe } from '@oogabooga/core'
import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { CHAIN_ID, comparisonDb, getConnector, OOGA_DEPLOYER } from '../config'
import { querySwapSchema } from '../schemas'

export type ComparisonResult = {
  oogaBooga: SuccessfulQuote | null
  kyberSwap: SuccessfulQuote | null
  comparison: {
    bestPrice: 'oogaBooga' | 'kyberSwap' | 'equal' | 'none'
    priceDifference: bigint
    priceDifferencePercentage: number
    oogaBoogaAmountOut: bigint
    kyberSwapAmountOut: bigint
  }
}

export const compareHandler = new Elysia({
  prefix: '/compare',
})
  .decorate({
    comparisonDb,
  })
  .get(
    '',
    async ({
      query: { tokenIn, tokenOut, amount, to, maxSlippage },
      comparisonDb,
    }) => {
      // Get quotes from both oogaBooga and kyberSwap
      const oogaBoogaConnector = getConnector(CHAIN_ID, 'oogaBooga')
      const kyberSwapConnector = getConnector(CHAIN_ID, 'kyberSwap')

      if (!oogaBoogaConnector) {
        logger.error('oogaBooga connector not found')
        return {
          error: 'oogaBooga connector not available',
        }
      }

      if (!kyberSwapConnector) {
        logger.error('kyberSwap connector not found')
        return {
          error: 'kyberSwap connector not available',
        }
      }

      // Get quotes from both connectors
      const [oogaBoogaResult, kyberSwapResult]: [
        Safe<SwapQuoteResponse>,
        Safe<SwapQuoteResponse>,
      ] = await Promise.all([
        oogaBoogaConnector.getSwapQuote({
          tokenIn,
          tokenOut,
          amount,
          to: to ?? OOGA_DEPLOYER,
          maxSlippage,
        }),
        kyberSwapConnector.getSwapQuote({
          tokenIn,
          tokenOut,
          amount,
          to: to ?? OOGA_DEPLOYER,
          maxSlippage,
        }),
      ])

      // Extract successful quotes
      const oogaBoogaQuote = isSuccessfulQuote(oogaBoogaResult)
        ? oogaBoogaResult[1]
        : null
      const kyberSwapQuote = isSuccessfulQuote(kyberSwapResult)
        ? kyberSwapResult[1]
        : null

      // Calculate comparison metrics
      const comparison = calculateComparison(oogaBoogaQuote, kyberSwapQuote)

      const result: ComparisonResult = {
        oogaBooga: oogaBoogaQuote,
        kyberSwap: kyberSwapQuote,
        comparison,
      }

      // Save comparison to database
      try {
        comparisonDb.saveComparison(
          {
            tokenIn,
            tokenOut,
            amount,
            to,
            maxSlippage,
          },
          result,
        )
      } catch (error) {
        logger.error('Failed to save comparison to database', error)
      }

      return result
    },
    {
      query: querySwapSchema,
    },
  )

function calculateComparison(
  oogaBoogaQuote: SuccessfulQuote | null,
  kyberSwapQuote: SuccessfulQuote | null,
): ComparisonResult['comparison'] {
  const oogaBoogaAmountOut = oogaBoogaQuote?.amountOut ?? 0n
  const kyberSwapAmountOut = kyberSwapQuote?.amountOut ?? 0n

  // If neither quote is available
  if (!oogaBoogaQuote && !kyberSwapQuote) {
    return {
      bestPrice: 'none',
      priceDifference: 0n,
      priceDifferencePercentage: 0,
      oogaBoogaAmountOut: 0n,
      kyberSwapAmountOut: 0n,
    }
  }

  // If only one quote is available
  if (!oogaBoogaQuote) {
    return {
      bestPrice: 'kyberSwap',
      priceDifference: kyberSwapAmountOut,
      priceDifferencePercentage: 100,
      oogaBoogaAmountOut: 0n,
      kyberSwapAmountOut,
    }
  }

  if (!kyberSwapQuote) {
    return {
      bestPrice: 'oogaBooga',
      priceDifference: oogaBoogaAmountOut,
      priceDifferencePercentage: 100,
      oogaBoogaAmountOut,
      kyberSwapAmountOut: 0n,
    }
  }

  // Both quotes are available, compare them
  const priceDifference =
    oogaBoogaAmountOut > kyberSwapAmountOut
      ? oogaBoogaAmountOut - kyberSwapAmountOut
      : kyberSwapAmountOut - oogaBoogaAmountOut

  const priceDifferencePercentage =
    oogaBoogaAmountOut > 0n && kyberSwapAmountOut > 0n
      ? Number(
          (priceDifference * 10000n) /
            (oogaBoogaAmountOut > kyberSwapAmountOut
              ? kyberSwapAmountOut
              : oogaBoogaAmountOut),
        ) / 100
      : 0

  let bestPrice: 'oogaBooga' | 'kyberSwap' | 'equal'
  if (oogaBoogaAmountOut > kyberSwapAmountOut) {
    bestPrice = 'oogaBooga'
  } else if (kyberSwapAmountOut > oogaBoogaAmountOut) {
    bestPrice = 'kyberSwap'
  } else {
    bestPrice = 'equal'
  }

  return {
    bestPrice,
    priceDifference,
    priceDifferencePercentage,
    oogaBoogaAmountOut,
    kyberSwapAmountOut,
  }
}
