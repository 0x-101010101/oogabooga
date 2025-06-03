import { safeReliableTry, toLowerCaseAddress } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { LiquidityProviders } from '@oogabooga/graph'
import { type Address, type PublicClient, erc20Abi } from 'viem'
import type {
  PublicAPIClient,
  RouterAPIClient,
  SupportedChainId,
} from './config'
import {
  internalRouterPriceQuery,
  internalRouterSwapQuery,
  publicRouterPriceQuery,
  publicRouterSwapQuery,
} from './swap-query'

export const testPricesReliability = async (
  client: PublicClient,
  router: RouterAPIClient,
  publicRouter: PublicAPIClient,
  isPublicRouter: boolean,
  tokenIn: Address,
  tokenOut: Address,
  amount: bigint,
  account: Address,
  isProd: boolean,
  chainId: `${SupportedChainId}`,
  maxSlippage = 0.001,
  liquidityProviders: LiquidityProviders[] = [],
  deviationTollerance = 0.01,
) => {
  const [swapResults, pricesResults, tokenMetadataResults] = await Promise.all([
    isPublicRouter
      ? publicRouterSwapQuery(publicRouter, {
          tokenIn,
          tokenOut,
          amount,
          to: account,
          maxSlippage,
          liquidityProviders,
          isProd,
          chainId,
        })
      : internalRouterSwapQuery(router, {
          tokenIn,
          tokenOut,
          amount,
          to: account,
          maxSlippage,
          liquidityProviders,
          isProd,
          chainId,
        }),
    isPublicRouter
      ? publicRouterPriceQuery(publicRouter)
      : internalRouterPriceQuery(router),
    safeReliableTry(() =>
      client.multicall({
        allowFailure: false,
        contracts: [
          {
            address: tokenIn,
            abi: erc20Abi,
            functionName: 'symbol',
          },
          {
            address: tokenOut,
            abi: erc20Abi,
            functionName: 'symbol',
          },
          {
            address: tokenOut,
            abi: erc20Abi,
            functionName: 'decimals',
          },
        ],
      }),
    ),
  ])

  const [pricesErr, prices] = pricesResults
  const [swapResultsErr, swap] = swapResults
  const [tokensMetadataErr, tokensMetadata] = tokenMetadataResults

  if (pricesErr) {
    return [false, pricesErr]
  }

  if (tokensMetadataErr) {
    return [false, tokensMetadataErr]
  }

  if (swapResultsErr || !swap) {
    return [false, swapResultsErr]
  }

  const tokenInSymbol = tokensMetadata[0]
  const tokenOutSymbol = tokensMetadata[1]
  const tokenOutDecimals = tokensMetadata[2]

  const price = prices.get(toLowerCaseAddress(tokenOut))

  if (price === undefined) {
    const res = '[price-checker]: Price for token not found'
    logger.warning(res)
    return [false, res]
  }

  const normalizedOutput =
    Number(swap.assumedAmountOut) / 10 ** tokenOutDecimals

  const deviation = Math.abs(price - normalizedOutput) / price

  if (deviation >= deviationTollerance) {
    const desc = `🚫 ${isProd ? 'PROD' : 'DEV'} ${client.chain?.id} Price deviation too high. Swap output: ${normalizedOutput} Price: ${price} Deviation: ${deviation.toFixed(2)}% ${tokenInSymbol} -> ${tokenOutSymbol}`
    logger.info(desc, { swap, price, normalizedOutput, deviation })
    return [false, desc]
  }

  const desc = `✅ [${isProd ? 'PROD' : 'DEV'}] ${chainId} Success: Price deviation within tolerance interval. Swap output: ${normalizedOutput} Price: ${price} Deviation: ${deviation.toFixed(2)}% ${tokenInSymbol} -> ${tokenOutSymbol}`
  logger.info(desc)
  return [true, desc]
}
