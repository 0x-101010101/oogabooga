import {
  getDebugClient,
  getPublicClient,
  type Safe,
  type SafePromise,
  safeError,
  safeResult,
  safeTry,
  TokenSlotTracer,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { ChainId } from '@oogabooga/graph'
import { OBRouterAbi } from '@oogabooga/graph/abi'
import { SIMULATION_FROM } from '@oogabooga/graph/config'
import { type Address, type Hex, hexToBigInt, type StateOverride } from 'viem'
import { decodeErrorResult } from 'viem/utils'
import type {
  AggregatorId,
  CallResult,
  SimulatedQuote,
  SimulationResult,
  WrappedQuote,
} from './types'

export const HYPER_EVM_GAS_LIMIT = 2e6 // max allowed gas on Hyper EVM
export const GAS_COVERAGE_CAP = 0.9 // 90% of the limit

export class QuoteSimulator {
  private readonly chainId: ChainId
  private readonly rpcUrl: string
  private readonly alchemyRpcUrl: string
  private readonly isDev: boolean
  private readonly tokenSlotTracer: TokenSlotTracer
  constructor(options: {
    chainId: ChainId
    rpcUrl: string
    alchemyRpcUrl: string
    isDev: boolean
  }) {
    this.chainId = options.chainId
    this.rpcUrl = options.rpcUrl
    this.alchemyRpcUrl = options.alchemyRpcUrl
    this.isDev = options.isDev
    this.tokenSlotTracer = new TokenSlotTracer({
      chainId: this.chainId,
      debugClient: getDebugClient(this.chainId, this.alchemyRpcUrl),
    })
  }

  async simulateQuotesFallback(
    from: Address,
    to: Address,
    data: Hex,
    value: bigint,
    publicClient: ReturnType<typeof getPublicClient>,
    stateOverride: StateOverride,
  ): SafePromise<CallResult> {
    const [err, result] = await safeTry(
      publicClient.call({
        account: from,
        to,
        data,
        value,
        stateOverride,
      }),
    )
    if (err) return safeError(err)

    const [err2, gasUsed] = await safeTry(
      publicClient.estimateGas({
        account: from,
        to,
        data,
        value,
        stateOverride,
      }),
    )
    if (err2) return safeError(err2)
    return safeResult({
      status: 'success',
      gasUsed,
      data: result.data ?? '0x',
    })
  }

  async simulateQuotesWithOutput(
    quotes: WrappedQuote[],
    tokenIn: Address,
    tokenOut: Address,
    amountIn: bigint,
  ): SafePromise<SimulationResult> {
    const client = getPublicClient(this.chainId, this.rpcUrl)
    const debugClient = getDebugClient(this.chainId, this.alchemyRpcUrl)

    // find if there is any quote with different routerAddr, if yes throw an error
    if (quotes.some((quote) => quote.routerAddr !== quotes[0].routerAddr)) {
      return safeError(new Error('Quotes have different router addresses'))
    }

    // state overrides should be same for all quotes
    const [err, stateOverrides] =
      await this.tokenSlotTracer.getUnlimitedBalanceStateOverrides(
        SIMULATION_FROM,
        quotes[0].routerAddr, // should be same for all quotes
        tokenIn,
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

    let callResults: CallResult[] = simulationResults.map(
      (block) => block.calls?.[0],
    )

    // Create a mapping from quote to result
    const quoteToResultMap = new Map<WrappedQuote, CallResult>()

    // First, map successful simulations
    for (const [index, quote] of quotes.entries()) {
      const callResult = callResults?.[index]
      if (!callResult) {
        quoteToResultMap.set(quote, {
          status: 'failure',
          data: '0x',
          gasUsed: 0n,
          error: new Error(
            `Call result missing for ${quote.aggregator}, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amountIn: ${amountIn}`,
          ),
        })
        continue
      }
      if (callResult?.status === 'success') {
        quoteToResultMap.set(quote, callResult)
      }
    }

    // For unsuccessful simulations, try fallback
    const unsuccessfulQuotes = quotes.filter((_quote, index) => {
      const callResult = callResults[index]
      return callResult?.status !== 'success'
    })

    const fallbackCallResults = await Promise.all(
      unsuccessfulQuotes.map(async (quote) => {
        return this.simulateQuotesFallback(
          SIMULATION_FROM,
          quote.routerAddr,
          quote.calldata,
          quote.value ?? 0n,
          client,
          stateOverrides,
        )
      }),
    )

    // override successful fallback results to the map
    for (const [index, quote] of unsuccessfulQuotes.entries()) {
      const fallbackResult = fallbackCallResults[index]
      if (fallbackResult[1]) {
        // successful fallback
        quoteToResultMap.set(quote, fallbackResult[1])
      }
    }

    // Convert map back to array in the same order as quotes
    callResults = quotes.map((quote) => {
      const result = quoteToResultMap.get(quote)
      if (!result) {
        // Create a failure result for quotes that couldn't be processed
        return {
          status: 'failure',
          data: '0x',
          gasUsed: 0n,
          error: new Error(
            `Quote result could not be found after all simulation attempts for ${quote.aggregator}, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amountIn: ${amountIn}, routerAddr: ${quote.routerAddr}, calldata: ${quote.calldata}`,
          ),
        }
      }
      return result
    })

    // Re-categorize results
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
              `Simulation failed for ${aggregator}: No error data returned, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amountIn: ${amountIn}, callResult.data: ${callResult.data}, callResult.error: ${callResult.error?.message}, callResult.status: ${callResult.status}, callResult.gasUsed: ${callResult.gasUsed}`,
            )
          }

          if (this.isDev) {
            // only for ooga quotes
            await Promise.all(
              quotes
                .filter((quote) => quote.aggregator === 'oogaBooga')
                .map(async (quote) => {
                  const [debuggerStateOverridesError, debuggerStateOverrides] =
                    await this.tokenSlotTracer.getUnlimitedBalanceStateOverridesTraceCall(
                      SIMULATION_FROM,
                      quote.routerAddr,
                      tokenIn,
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
        return this.processSucessfulCallResult(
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

  private processSucessfulCallResult(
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

    const [gasLimitError] = this.checkGasLimit(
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

  private checkGasLimit(
    gasEstimate: bigint,
    aggregator: AggregatorId,
    tokenIn: Address,
    tokenOut: Address,
    amountIn: bigint,
  ) {
    if (
      this.chainId === ChainId.HYPER_EVM &&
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
}
