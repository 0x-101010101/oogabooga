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
import { OBRouterAbi } from '@oogabooga/graph/abi'
import { SIMULATION_FROM } from '@oogabooga/graph/config'
import { type Address, hexToBigInt } from 'viem'
import { decodeErrorResult } from 'viem/utils'
import { ALCHEMY_RPC_URL, CHAIN_ID, RPC_URL } from '../config'
import type { WrappedQuote } from '../utils'

export const HYPER_EVM_GAS_LIMIT = 2e6 // max allowed gas on Hyper EVM
export const GAS_COVERAGE_CAP = 0.9 // 90% of the limit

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

      return safeError(new Error('SimulateCalls failed'))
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
