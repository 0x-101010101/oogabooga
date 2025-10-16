import { safeReliableTry, toLowerCaseAddress } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { LiquidityProviders } from '@oogabooga/graph'
import { type Address, erc20Abi, type PublicClient } from 'viem'
import type {
  PublicAPIClient,
  RouterAPIClient,
  SwapCheckerSupportedChainId,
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
  chainId: SwapCheckerSupportedChainId,
  maxSlippage = 0.001,
  liquidityProviders: LiquidityProviders = [],
  deviationTolerance = 0.01,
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
            address: tokenIn,
            abi: erc20Abi,
            functionName: 'decimals',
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
  const tokenInDecimals = tokensMetadata[2]
  const tokenOutDecimals = tokensMetadata[3]

  const priceIn = prices.get(toLowerCaseAddress(tokenIn))
  const priceOut = prices.get(toLowerCaseAddress(tokenOut))

  if (priceIn === undefined) {
    const res = `[price-checker]: Price for input token ${tokenInSymbol} not found`
    logger.warning(res)
    return [false, res]
  }

  if (priceOut === undefined) {
    const res = `[price-checker]: Price for output token ${tokenOutSymbol} not found`
    logger.warning(res)
    return [false, res]
  }

  // Calculate normalized amounts
  const normalizedInput = Number(amount) / 10 ** tokenInDecimals
  const normalizedOutput =
    Number(swap.assumedAmountOut) / 10 ** tokenOutDecimals

  // Calculate USD values
  const inputValueUSD = normalizedInput * priceIn
  const outputValueUSD = normalizedOutput * priceOut

  // Calculate deviation between input and output USD values
  const deviation = Math.abs(inputValueUSD - outputValueUSD) / inputValueUSD

  if (deviation >= deviationTolerance) {
    const desc = `🚫 ${isProd ? 'PROD' : 'DEV'} ${client.chain?.id} Price deviation too high. Input: ${normalizedInput.toFixed(6)} ${tokenInSymbol} ($${inputValueUSD.toFixed(2)}) Output: ${normalizedOutput.toFixed(6)} ${tokenOutSymbol} ($${outputValueUSD.toFixed(2)}) Deviation: ${(deviation * 100).toFixed(2)}%`
    logger.info(desc, {
      swap,
      priceIn,
      priceOut,
      normalizedInput,
      normalizedOutput,
      inputValueUSD,
      outputValueUSD,
      deviation,
    })
    return [false, desc]
  }

  const desc = `✅ [${isProd ? 'PROD' : 'DEV'}] ${chainId} Success: Price deviation within tolerance. Input: ${normalizedInput.toFixed(6)} ${tokenInSymbol} ($${inputValueUSD.toFixed(2)}) Output: ${normalizedOutput.toFixed(6)} ${tokenOutSymbol} ($${outputValueUSD.toFixed(2)}) Deviation: ${(deviation * 100).toFixed(2)}%`
  logger.info(desc)
  return [true, desc]
}
