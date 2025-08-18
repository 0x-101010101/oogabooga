import {
  type DebugClient,
  getDebugClient,
  getPublicClient,
  getUnlimitedBalanceStateOverrides,
  getUnlimitedBalanceStateOverridesTraceCall,
  type RpcCallTrace,
  type SafePromise,
  safeError,
  safeResult,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId } from '@oogabooga/graph'
import { OBRouterAbi } from '@oogabooga/graph/abi'
import { SIMULATION_FROM } from '@oogabooga/graph/config'
import { type Address, hexToBigInt } from 'viem'
import { decodeErrorResult } from 'viem/utils'
import { ALCHEMY_RPC_URL, CHAIN_ID, RPC_URL } from '../config'
import type { WrappedQuote } from '../utils'

export const HYPER_EVM_GAS_LIMIT = 2e6 // max allowed gas on Hyper EVM
export const GAS_COVERAGE_CAP = 0.9 // 90% of the limit

async function simulateWithTraceCall(
  quote: WrappedQuote,
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
  debugClient: DebugClient,
): SafePromise<{ gasEstimate: bigint; outputAmount: bigint }> {
  const [errGetStateOverrides, stateOverrides] =
    await getUnlimitedBalanceStateOverridesTraceCall(
      SIMULATION_FROM,
      quote.routerAddr,
      tokenIn,
      CHAIN_ID,
      debugClient,
    )
  if (errGetStateOverrides) return safeError(errGetStateOverrides)

  const [traceError, traceResult] = await safeTry(
    debugClient.traceCall({
      account: SIMULATION_FROM,
      to: quote.routerAddr,
      data: quote.calldata,
      value: quote.value ?? 0n,
      stateOverride: stateOverrides,
      tracer: 'callTracer',
    }) as Promise<RpcCallTrace>,
  )

  if (traceError || !traceResult)
    return safeError(
      new Error(`Trace call failed: ${traceError?.message ?? 'Unknown error'}`),
    )

  if (traceResult.error) {
    try {
      if (traceResult.output) {
        const decodedError = decodeErrorResult({
          abi: OBRouterAbi,
          data: traceResult.output,
        })
        logger.error('Revert reason', {
          aggregator: quote.aggregator,
          decodedError,
        })
      }
    } catch (error) {
      logger.error('Could not decode error result', {
        error,
      })
    }

    logger.error('Trace call failed', {
      aggregator: quote.aggregator,
      tokenIn,
      tokenOut,
      amountIn,
      error: traceResult.error,
    })
    return safeError(new Error(`Trace call failed: ${traceResult.error}`))
  }

  const gasEstimate = traceResult.gasUsed ? BigInt(traceResult.gasUsed) : 0n
  const lastCallOutput =
    traceResult.calls?.[traceResult.calls.length - 1]?.output ?? '0x'

  const outputAmount = hexToBigInt(lastCallOutput)

  const [gasLimitError] = checkGasLimit(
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
    const debugClient = getDebugClient(CHAIN_ID, ALCHEMY_RPC_URL)

    if (!quote.calldata || !quote.routerAddr) {
      return safeError(new Error('Missing calldata or router address'))
    }

    const [err, stateOverrides] = await getUnlimitedBalanceStateOverrides(
      SIMULATION_FROM,
      quote.routerAddr,
      tokenIn,
      CHAIN_ID,
      debugClient,
    )
    if (err) return safeError(err)

    const [simulationError, simulationResult] = await safeTry(
      client.simulateBlocks({
        blocks: [
          {
            calls: [
              {
                from: SIMULATION_FROM,
                to: quote.routerAddr,
                data: quote.calldata,
                value: quote.value ?? 0n,
              },
            ],
            stateOverrides,
            blockOverrides: {
              gasLimit: BigInt(HYPER_EVM_GAS_LIMIT),
            },
          },
        ],
      }),
    )

    const callResult = simulationResult?.[0]?.calls?.[0]

    if (simulationError || !callResult || callResult.status !== 'success') {
      if (callResult) {
        try {
          const error = decodeErrorResult({
            abi: OBRouterAbi,
            data: callResult.data,
          })
          logger.error('Revert reason', {
            aggregator: quote.aggregator,
            error,
          })
        } catch (error) {
          logger.error('Could not decode error result', {
            error,
          })
        }
      }

      logger.warning('SimulateCalls failed, falling back to traceCall', {
        aggregator: quote.aggregator,
      })

      // Fallback to traceCall
      return await simulateWithTraceCall(
        quote,
        tokenIn,
        tokenOut,
        amountIn,
        debugClient,
      )
    }

    const gasEstimate = callResult.gasUsed ?? 0n
    const returnData = callResult.data

    const outputAmount = hexToBigInt(returnData)

    const [gasLimitError] = checkGasLimit(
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
