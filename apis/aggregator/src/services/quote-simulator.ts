import {
  getDebugClient,
  getPublicClient,
  getUnlimitedBalanceStateOverrides,
  getUnlimitedBalanceStateOverridesTraceCall,
  type Safe,
  type SafePromise,
  safeError,
  safeResult,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { ChainId } from '@oogabooga/graph'
import { OBRouterAbi } from '@oogabooga/graph/abi'
import { SIMULATION_FROM } from '@oogabooga/graph/config'
import { type Address, type Hex, hexToBigInt } from 'viem'
import { decodeErrorResult } from 'viem/utils'
import { ALCHEMY_RPC_URL, CHAIN_ID, IS_DEV, RPC_URL } from '../config'
import type { AggregatorId } from '../types'
import type { SimulatedQuote, WrappedQuote } from '../utils'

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

export type SimulationResult = {
  successful: SimulatedQuote[]
  unsuccessful: Error[]
}

export async function simulateQuotesWithOutput(
  quotes: WrappedQuote[],
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
): SafePromise<SimulationResult> {
  const client = getPublicClient(CHAIN_ID, RPC_URL)
  const debugClient = getDebugClient(CHAIN_ID, ALCHEMY_RPC_URL)

  // find if there is any quote with different routerAddr, if yes throw an error
  if (quotes.some((quote) => quote.routerAddr !== quotes[0].routerAddr)) {
    return safeError(new Error('Quotes have different router addresses'))
  }

  // state overrides should be same for all quotes
  const [err, stateOverrides] = await getUnlimitedBalanceStateOverrides(
    SIMULATION_FROM,
    quotes[0].routerAddr, // should be same for all quotes
    tokenIn,
    CHAIN_ID,
    debugClient,
  )
  if (err) return safeError(err)

  const [simulationError, simulationResults] = await safeTry(
    client.simulateBlocks({
      blocks: quotes.map((quote) => ({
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
      })),
    }),
  )

  if (simulationError) {
    return safeError(simulationError)
  }

  const callResults = simulationResults.map((block) => block.calls?.[0])

  const unsuccessfulSimulations = callResults.filter(
    (callResult) => callResult.status !== 'success',
  )
  const successfulSimulations = callResults.filter(
    (callResult) => callResult.status === 'success',
  )

  const results: SimulatedQuote[] = []

  const aggregatorIds = quotes.map((quote) => quote.aggregator)

  // Extract errors from unsuccessful simulations
  const unsuccessfulPairs = _.zip(
    unsuccessfulSimulations,
    aggregatorIds,
  ).filter(([callResult, _]) => callResult !== undefined)

  const unsuccessfulErrorResults = await Promise.all(
    unsuccessfulPairs.map(async ([callResult, aggregator]) => {
      try {
        if (!callResult.data || callResult.data === '0x') {
          return new Error(
            `Simulation failed for ${aggregator}: No error data returned, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amountIn: ${amountIn}, callResult: ${JSON.stringify(callResult)}`,
          )
        }

        if (IS_DEV) {
          // only for ooga quotes
          await Promise.all(
            quotes
              .filter((quote) => quote.aggregator === 'oogaBooga')
              .map(async (quote) => {
                const [debuggerStateOverridesError, debuggerStateOverrides] =
                  await getUnlimitedBalanceStateOverridesTraceCall(
                    SIMULATION_FROM,
                    quote.routerAddr,
                    tokenIn,
                    CHAIN_ID,
                    debugClient,
                  )

                if (debuggerStateOverridesError) {
                  logger.error('State overrides error for oogaBooga', {
                    err: debuggerStateOverridesError,
                    tokenIn,
                    tokenOut,
                    amountIn,
                  })
                }

                const [err, result] = await safeTry(
                  debugClient.traceCall({
                    account: SIMULATION_FROM,
                    to: quote.routerAddr,
                    data: quote.calldata,
                    value: quote.value ?? 0n,
                    stateOverride: debuggerStateOverrides,
                  }),
                )
                if (err) {
                  logger.error('Simulation failed for oogaBooga', {
                    err,
                    tokenIn,
                    tokenOut,
                    amountIn,
                  })
                } else {
                  logger.warning('Trace result for oogaBooga', {
                    result,
                  })
                }
              }),
          )
        }

        const error = decodeErrorResult({
          abi: OBRouterAbi,
          data: callResult.data,
        })
        return new Error(
          `${error.errorName} on ${aggregator}, reason: ${error.args}, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amountIn: ${amountIn}, callResult: ${JSON.stringify(callResult)}`,
        )
      } catch (decodeError) {
        if (decodeError instanceof Error) {
          return new Error(
            `${decodeError.message} on ${aggregator}, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amountIn: ${amountIn}, callResult: ${JSON.stringify(callResult)}`,
          )
        }
        return new Error(
          `${decodeError} on ${aggregator}, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amountIn: ${amountIn}, callResult: ${JSON.stringify(callResult)}`,
        )
      }
    }),
  )

  const resultsFromSuccessfulSimulations = successfulSimulations.map(
    (callResult, index) => {
      return processSucessfulCallResult(
        callResult,
        quotes[index].aggregator,
        tokenIn,
        tokenOut,
        amountIn,
      )
    },
  )

  for (const [error, result] of resultsFromSuccessfulSimulations) {
    if (error) {
      unsuccessfulErrorResults.push(error)
    } else {
      const correspondingQuote = quotes.find(
        (quote) => quote.aggregator === result.aggregator,
      )
      if (!correspondingQuote) {
        unsuccessfulErrorResults.push(
          new Error(`Corresponding quote not found for ${result.aggregator}`),
        )
        continue
      }
      results.push({
        ...correspondingQuote,
        gas: result.gasEstimate,
        simulationAmountOut: result.outputAmount,
      })
    }
  }

  return safeResult({
    successful: results,
    unsuccessful: unsuccessfulErrorResults,
  })
}

function processSucessfulCallResult(
  callResult: { gasUsed: bigint; data: Hex },
  aggregator: AggregatorId,
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
): Safe<{
  gasEstimate: bigint
  outputAmount: bigint
  aggregator: AggregatorId
}> {
  if (callResult.data === '0x') {
    return safeError(
      new Error(
        `Simulation failed for ${aggregator}, no data returned, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amountIn: ${amountIn}, callResult: ${JSON.stringify(callResult)}`,
      ),
    )
  }

  if (callResult.gasUsed === 0n) {
    return safeError(
      new Error(
        `Simulation failed for ${aggregator}, gas used is 0, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amountIn: ${amountIn}, callResult: ${JSON.stringify(callResult)}`,
      ),
    )
  }

  const gasEstimate = callResult.gasUsed
  const returnData = callResult.data

  const outputAmount = hexToBigInt(returnData)

  const [gasLimitError] = checkGasLimit(
    gasEstimate,
    aggregator,
    tokenIn,
    tokenOut,
    amountIn,
  )

  if (gasLimitError) {
    return safeError(gasLimitError)
  }

  return safeResult({
    gasEstimate,
    outputAmount,
    aggregator,
  })
}
