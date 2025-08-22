import {
  getDebugClient,
  getPublicClient,
  getUnlimitedBalanceStateOverrides,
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
import { ALCHEMY_RPC_URL, CHAIN_ID, RPC_URL } from '../config'
import type { AggregatorId } from '../types'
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

export async function simulateQuotesWithOutput(
  quotes: WrappedQuote[],
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
): SafePromise<[Error[], { gasEstimate: bigint; outputAmount: bigint }[]]> {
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

  const results: { gasEstimate: bigint; outputAmount: bigint }[] = []

  const aggregatorIds = quotes.map((quote) => quote.aggregator)
  // Extract errors from unsuccessful simulations
  const unsuccessfulPairs = _.zip(
    unsuccessfulSimulations,
    aggregatorIds,
  ).filter(([callResult, _]) => callResult !== undefined)

  const unsuccessfulErrorResults = unsuccessfulPairs.map(
    ([callResult, aggregator]) => {
      try {
        if (!callResult.data) {
          return new Error(
            `Simulation failed for ${aggregator}: No error data returned`,
            {
              cause: callResult,
            },
          )
        }

        const error = decodeErrorResult({
          abi: OBRouterAbi,
          data: callResult.data,
        })
        return new Error(
          `${error.errorName} on ${aggregator}, reason: ${error.args}`,
          { cause: callResult },
        )
      } catch (decodeError) {
        if (decodeError instanceof Error) {
          return new Error(`${decodeError.message} on ${aggregator}`, {
            cause: callResult,
          })
        }
        return new Error(`${decodeError} on ${aggregator}`, {
          cause: callResult,
        })
      }
    },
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

  results.push(
    ...resultsFromSuccessfulSimulations
      .map((result) => result[1])
      .filter((result) => result !== undefined),
  )

  // Extract errors from successful simulations
  const processingErrorsFromSuccessfulSimulations =
    resultsFromSuccessfulSimulations
      .map((result) => result[0])
      .filter((result) => result !== undefined)

  if (processingErrorsFromSuccessfulSimulations.length > 0) {
    const processingErrorPairsFromSuccessfulSimulations = _.zip(
      processingErrorsFromSuccessfulSimulations,
      aggregatorIds,
    )

    const processingErrorObjectsFromSuccessfulSimulations =
      processingErrorPairsFromSuccessfulSimulations
        .filter(
          ([error, _]) => error !== undefined && Object.keys(error).length > 0,
        )
        .map(([error, aggregator]) => new Error(`${error} on ${aggregator}`))

    unsuccessfulErrorResults.push(
      ...processingErrorObjectsFromSuccessfulSimulations,
    )
  }

  return safeResult([unsuccessfulErrorResults, results])
}

function processSucessfulCallResult(
  callResult: { gasUsed: bigint; data: Hex },
  aggregator: AggregatorId,
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
): Safe<{ gasEstimate: bigint; outputAmount: bigint }> {
  const gasEstimate = callResult.gasUsed ?? 0n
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
  })
}
