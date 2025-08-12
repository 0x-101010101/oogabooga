import {
  getPublicClient,
  getUnlimitedBalanceStateOverrides,
  type SafePromise,
  safeError,
  safeResult,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId } from '@oogabooga/graph'
import type { Address, Hex } from 'viem'
import { CHAIN_ID, RPC_URL } from '../config'
import type { SuccessfulQuote } from '../connectors/base'

export const HYPER_EVM_GAS_LIMIT = 2e6 // max allowed gas on Hyper EVM
export const GAS_COVERAGE_CAP = 0.9 // 90% of the limit

export async function simulateQuote(
  quote: SuccessfulQuote,
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
  userAddress: Address,
): SafePromise<{ gasEstimate: bigint }> {
  try {
    const client = getPublicClient(CHAIN_ID, RPC_URL)

    if (!quote.calldata || !quote.routerAddr) {
      return safeError(new Error('Missing calldata or router address'))
    }
    const stateOverride = getUnlimitedBalanceStateOverrides(
      userAddress,
      tokenIn,
      quote.routerAddr,
    )

    const [gasError, gasEstimate] = await safeTry(
      client.estimateGas({
        account: userAddress,
        to: quote.routerAddr,
        value: quote.value ?? 0n,
        data: quote.calldata as Hex,
        stateOverride,
      }),
    )

    if (gasError) {
      logger.debug('Gas estimation failed', {
        aggregator: quote.aggregator,
        tokenIn,
        tokenOut,
        amountIn,
        error: gasError,
      })

      return safeError(new Error(`Gas estimation failed: ${gasError}`))
    }

    if (
      CHAIN_ID === ChainId.HYPER_EVM &&
      Number(gasEstimate) >= HYPER_EVM_GAS_LIMIT * GAS_COVERAGE_CAP
    ) {
      logger.debug('Gas estimate exceeds Hyper EVM limit', {
        aggregator: quote.aggregator,
        tokenIn,
        tokenOut,
        amountIn,
        gasEstimate,
      })

      return safeError(
        new Error(`Gas estimate exceeds Hyper EVM limit: ${gasEstimate}`),
      )
    }

    return safeResult({ gasEstimate })
  } catch (error) {
    logger.error('Unexpected error in simulateQuote', error, {
      aggregator: quote.aggregator,
      tokenIn,
      tokenOut,
      amountIn,
    })

    if (error instanceof Error) {
      return safeError(error)
    }

    return safeError(
      new Error(`Unexpected error in simulateQuote: ${String(error)}`),
    )
  }
}

export async function isQuoteValid(
  quote: SuccessfulQuote,
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
  userAddress: Address,
): Promise<boolean> {
  const [err] = await simulateQuote(
    quote,
    tokenIn,
    tokenOut,
    amountIn,
    userAddress,
  )

  if (err) {
    return false
  }

  return true
}

export async function getGasEstimate(
  quote: SuccessfulQuote,
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
  userAddress: Address,
) {
  const [err, result] = await simulateQuote(
    quote,
    tokenIn,
    tokenOut,
    amountIn,
    userAddress,
  )

  if (err) {
    return safeError(err)
  }

  return safeResult(result.gasEstimate)
}
