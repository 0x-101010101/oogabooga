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

export async function simulateQuoteWithOutput(
  quote: SuccessfulQuote,
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
  userAddress: Address,
): SafePromise<{ gasEstimate: bigint; outputAmount: bigint }> {
  try {
    const client = getPublicClient(CHAIN_ID, RPC_URL)

    if (!quote.calldata || !quote.routerAddr) {
      return safeError(new Error('Missing calldata or router address'))
    }

    const stateOverrides = getUnlimitedBalanceStateOverrides(
      userAddress,
      tokenIn,
      quote.routerAddr,
    )

    const [simulationError, simulationResult] = await safeTry(
      client.simulateCalls({
        account: userAddress,
        stateOverrides,
        calls: [
          {
            to: quote.routerAddr,
            value: quote.value ?? 0n,
            data: quote.calldata,
          },
        ],
      }),
    )

    if (simulationError) {
      logger.error('Quote simulation failed', {
        aggregator: quote.aggregator,
        tokenIn,
        tokenOut,
        amountIn,
        userAddress,
        routerAddr: quote.routerAddr,
        error: simulationError,
      })

      return safeError(new Error(`Quote simulation failed: ${simulationError}`))
    }

    const callResult = simulationResult.results[0]

    if (!callResult || callResult.status !== 'success') {
      const revertReason =
        callResult?.status === 'failure' ? callResult.error.message : 'unknown'

      logger.error(
        `[${quote.aggregator}]Quote simulation reverted`,
        callResult.error,
        {
          aggregator: quote.aggregator,
          tokenIn,
          tokenOut,
          amountIn,
          userAddress,
          routerAddr: quote.routerAddr,
          revertReason,
          callResult,
        },
      )

      return safeError(new Error(`Quote simulation reverted: ${revertReason}`))
    }

    const gasEstimate = callResult.gasUsed ?? 0n
    const returnData = callResult.data

    let outputAmount = 0n

    if (returnData && returnData !== '0x') {
      try {
        outputAmount = BigInt(returnData)
      } catch (parseError) {
        logger.warning('Failed to parse return data as output amount', {
          aggregator: quote.aggregator,
          returnData,
          error: parseError,
        })
      }
    }

    if (
      CHAIN_ID === ChainId.HYPER_EVM &&
      Number(gasEstimate) >= HYPER_EVM_GAS_LIMIT * GAS_COVERAGE_CAP
    ) {
      logger.error('Gas estimate exceeds Hyper EVM limit', {
        aggregator: quote.aggregator,
        tokenIn,
        tokenOut,
        amountIn,
        gasEstimate: gasEstimate.toString(),
      })

      return safeError(
        new Error(`Gas estimate exceeds Hyper EVM limit: ${gasEstimate}`),
      )
    }

    return safeResult({ gasEstimate, outputAmount })
  } catch (error) {
    logger.error('Unexpected error in simulateQuoteWithOutput', error, {
      aggregator: quote.aggregator,
      tokenIn,
      tokenOut,
      amountIn,
      userAddress,
    })

    if (error instanceof Error) {
      return safeError(error)
    }

    return safeError(
      new Error(
        `Unexpected error in simulateQuoteWithOutput: ${String(error)}`,
      ),
    )
  }
}
