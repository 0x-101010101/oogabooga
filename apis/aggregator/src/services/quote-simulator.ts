import {
  getDebugClient,
  getPublicClient,
  getUnlimitedBalanceStateOverrides,
  type SafePromise,
  safeError,
  safeResult,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId } from '@oogabooga/graph'
import { type Address, hexToBigInt, type StateOverride } from 'viem'
import { CHAIN_ID, RPC_URL } from '../config'
import type { WrappedQuote } from '../utils'

export const HYPER_EVM_GAS_LIMIT = 2e6 // max allowed gas on Hyper EVM
export const GAS_COVERAGE_CAP = 0.9 // 90% of the limit

async function simulateWithTraceCall(
  quote: WrappedQuote,
  userAddress: Address,
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
  stateOverrides: StateOverride,
): SafePromise<{ gasEstimate: bigint; outputAmount: bigint }> {
  const debugClient = getDebugClient(CHAIN_ID, RPC_URL)

  const [traceError, traceResult] = await safeTry(
    debugClient.traceCall({
      account: userAddress,
      to: quote.routerAddr,
      data: quote.calldata,
      value: quote.value ?? 0n,
      stateOverride: stateOverrides,
    }),
  )

  if (
    traceError ||
    !traceResult ||
    traceResult.error ||
    !traceResult.calls ||
    traceResult.calls.length === 0
  ) {
    return safeError(
      new Error(`Trace call failed: ${traceError?.message ?? 'unknown'}`),
    )
  }

  const gasEstimate = traceResult.gasUsed ? BigInt(traceResult.gasUsed) : 0n
  const lastCallOutput = traceResult.calls[traceResult.calls.length - 1].output

  const outputAmount = hexToBigInt(lastCallOutput)

  const [gasLimitError] = await checkGasLimit(
    gasEstimate,
    quote.aggregator,
    tokenIn,
    tokenOut,
    amountIn,
  )
  if (gasLimitError) {
    return safeError(gasLimitError)
  }
  return safeResult({ gasEstimate, outputAmount })
}
function checkGasLimit(
  gasEstimate: bigint,
  aggregator: string,
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
) {
  if (
    CHAIN_ID === ChainId.HYPER_EVM &&
    Number(gasEstimate) >= HYPER_EVM_GAS_LIMIT * GAS_COVERAGE_CAP
  ) {
    logger.error('Gas estimate exceeds Hyper EVM limit', {
      aggregator,
      tokenIn,
      tokenOut,
      amountIn,
      gasEstimate: gasEstimate.toString(),
    })

    return safeError(
      new Error(`Gas estimate exceeds Hyper EVM limit: ${gasEstimate}`),
    )
  }

  return safeResult(true)
}

export async function simulateQuoteWithOutput(
  quote: WrappedQuote,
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

    const callResult = simulationResult?.results[0]

    if (simulationError || !callResult || callResult.status !== 'success') {
      const revertReason =
        callResult?.status === 'failure' ? callResult.error.message : 'unknown'

      logger.warning('SimulateCalls failed, falling back to traceCall', {
        aggregator: quote.aggregator,
        revertReason,
        callResult,
      })

      // Fallback to traceCall
      return await simulateWithTraceCall(
        quote,
        userAddress,
        tokenIn,
        tokenOut,
        amountIn,
        stateOverrides,
      )
    }

    const gasEstimate = callResult.gasUsed ?? 0n
    const returnData = callResult.data

    const outputAmount = hexToBigInt(returnData)

    const [gasLimitError] = await checkGasLimit(
      gasEstimate,
      quote.aggregator,
      tokenIn,
      tokenOut,
      amountIn,
    )
    if (gasLimitError) {
      return safeError(gasLimitError)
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
