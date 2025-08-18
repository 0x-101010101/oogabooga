import type { getPublicClient, getWalletClient } from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import type { LiquidityProviders } from '@oogabooga/graph'
import { WNATIVE_ADDRESS } from '@oogabooga/graph'
import type { RouterAPI } from '@oogabooga/router-api/types'
import type { Address, Hex } from 'viem'
import type { FunctionParams } from './types'
import { nativeTokens } from './types'

/**
 * Calculate gas parameters for conversion execution.
 * We increase the priority fee in order to avoid slippage problems
 * We increase gas limit because transactions sometimes run out of gas
 * @param swapParams Swap parameters that are about to be passed to the smart contract
 * @param tokenInfo Token metadata that will be used in order to pass the contract the token to be withdrawn
 * @returns Gas parameters that will be passed to viem's writeContract function
 */
export async function getGasParameters(
  contractParams: FunctionParams,
  publicClient: ReturnType<typeof getPublicClient>,
  walletClient: ReturnType<typeof getWalletClient>,
  address: Address,
) {
  const gasEstimate = await publicClient.estimateContractGas({
    account: walletClient.account,
    address,
    ...contractParams,
  })

  const feeEstimates = await publicClient.estimateFeesPerGas()

  const adjustedGas = gasEstimate + (gasEstimate * 10n) / 100n

  const adjustedMaxPriorityFeePerGas = feeEstimates.maxPriorityFeePerGas
    ? (feeEstimates.maxPriorityFeePerGas * 15n) / 10n
    : undefined

  const adjustedMaxFeePerGas = feeEstimates.maxFeePerGas
    ? (feeEstimates.maxFeePerGas * 15n) / 10n
    : undefined

  return {
    gas: adjustedGas,
    maxPriorityFeePerGas: adjustedMaxPriorityFeePerGas,
    maxFeePerGas: adjustedMaxFeePerGas,
  }
}

/**
 * Calls router API in order to get data for swapping two tokens
 * @param token Input token
 * @param amount Amount of input token
 * @param tokenOut Output token
 * @param to Receiver of the swap result
 */
export async function getSwapRoutes(options: {
  token: Address
  amount: bigint
  tokenOut: Address
  to: Address
  chainId: number
  routerApiUrl: string
  maxSlippage: number
  liquidityProviders?: LiquidityProviders
  priceImpactThreshold?: number
}) {
  const {
    token,
    amount,
    tokenOut,
    to,
    chainId,
    routerApiUrl,
    maxSlippage,
    priceImpactThreshold,
    liquidityProviders,
  } = options
  const routeAPIClient = treaty<RouterAPI>(routerApiUrl)
  const { data: route, error } = await routeAPIClient.route.swap.v1.get({
    query: {
      amount,
      tokenIn: nativeTokens.includes(token)
        ? WNATIVE_ADDRESS[chainId as keyof typeof WNATIVE_ADDRESS]
        : token, // this is necessary because the contract automatically wraps native tokens into wrapped tokens before submitting the swap request
      tokenOut,
      to,
      maxSlippage,
      liquidityProviders,
    },
  })

  // Ignore the case for NoWay no need to log
  if (route?.status === 'NoWay') {
    logger.info('No way found for token', {
      token,
      amount,
      tokenOut,
      to,
      chainId,
    })
    return null
  }

  if (
    error ||
    !route ||
    route.status !== 'Success' ||
    !route.hasExecutionArgs
  ) {
    logger.error('Failed to get swap route', { token, error })
    return null
  }

  if (priceImpactThreshold && route.priceImpact < priceImpactThreshold) {
    logger.warning('Price impact too high', {
      token,
      priceImpact: route.priceImpact,
      priceImpactThreshold,
    })
    return null
  }

  logger.debug(`Route: ${JSON.stringify(route.route)}`)
  logger.debug(`Price impact: ${route.priceImpact}`)

  return {
    swapTokenInfo: route.routerArgs.swapTokenInfo,
    pathDefinition: route.routerArgs.pathDefinition as Hex,
    executor: route.routerArgs.executor,
    referralCode: route.routerArgs.referralCode,
  }
}
