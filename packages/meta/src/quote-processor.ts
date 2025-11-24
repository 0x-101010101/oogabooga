import {
  type Safe,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { Address } from 'viem'
import { GAS_MARGIN, GAS_TXN_CAP } from './constants'
import { applyGasMargin } from './gas'
import type { TokenPriceWatcher } from './price-watcher'
import type { QuoteSimulator } from './quote-simulator'
import type { TokenDecimalsCache } from './token-decimals-cache'
import type {
  AggregatorId,
  SimulatedQuote,
  SimulatedQuoteWithoutInternalData,
  SimulatedQuoteWithoutInternalDataAndExecutionData,
  SimulatedQuoteWithPriceImpact,
  SuccessfulQuote,
  WrappedQuote,
  WrappedQuoteWithoutInternalDataAndExecutionData,
  WrappedQuoteWithPriceImpact,
} from './types'
import {
  calculatePriceImpact,
  calculateSlippage,
  updateCalldataWithSimulation,
  wrapQuoteCalldata,
} from './utils'

export interface ProcessQuotesParams {
  tokenIn: Address
  tokenOut: Address
  to: Address
  maxSlippage: number
  amount: bigint
  quotes: SuccessfulQuote[]
  referralCode?: number
}

export interface ProcessSingleQuoteParams {
  tokenIn: Address
  tokenOut: Address
  to: Address
  maxSlippage: number
  amount: bigint
  quote: SuccessfulQuote
  referralCode?: number
}

export interface QuoteProcessingResult {
  processedQuotes: SimulatedQuoteWithoutInternalData[]
  competitorOneQuote: bigint
  competitorTwoQuote: bigint
}

export interface QuoteProcessingResultNoSimulation {
  processedQuotes: WrappedQuoteWithPriceImpact[]
  competitorOneQuote: bigint
  competitorTwoQuote: bigint
}

// Constants for aggregator codes (matching Solidity Codes.sol)
// Do not change these values without updating the OBExecutor.sol contract
export const AGGREGATOR_CODES = {
  HYPERBLOOM: 1,
  KYBER: 2,
  LIQUID: 3,
  OPENOCEAN: 4,
  LIFI: 6,
  OOGABOOGA: 7,
  BEBOP: 8,
  GLUEX: 9,
  ENSO: 10,
  EISEN: 11,
  HYPERFLOW: 12,
  FIBROUS: 13,
  NORDSTERN: 14,
} as const

export const AGGREGATOR_TYPE_MAP: Record<AggregatorId, number> = {
  hyperBloom: AGGREGATOR_CODES.HYPERBLOOM,
  kyberSwap: AGGREGATOR_CODES.KYBER,
  liquidSwap: AGGREGATOR_CODES.LIQUID,
  openOcean: AGGREGATOR_CODES.OPENOCEAN,
  lifi: AGGREGATOR_CODES.LIFI,
  oogaBooga: AGGREGATOR_CODES.OOGABOOGA,
  bebop: AGGREGATOR_CODES.BEBOP,
  gluex: AGGREGATOR_CODES.GLUEX,
  enso: AGGREGATOR_CODES.ENSO,
  eisen: AGGREGATOR_CODES.EISEN,
  hyperflow: AGGREGATOR_CODES.HYPERFLOW,
  fibrous: AGGREGATOR_CODES.FIBROUS,
  nordstern: AGGREGATOR_CODES.NORDSTERN,
}

// Alias for the aggregator command code
// This is the code for the aggregator command in the OBExecutor.sol contract
// Do not change this value without updating the OBExecutor.sol contract
export const AGGREGATOR_COMMAND_CODE = 5

/**
 * Processes quotes through the complete pipeline:
 * 1. Filters quotes with execution data
 * 2. Calculates competitor quotes
 * 3. Wraps calldata
 * 4. Simulates execution
 * 5. Calculates price impact
 * 6. Re-wraps with simulation results
 */
export class QuoteProcessor {
  private readonly quoteSimulator: QuoteSimulator
  private readonly tokenPriceWatcher: TokenPriceWatcher
  private readonly tokenDecimalsCache: TokenDecimalsCache
  private readonly executor: Address
  private readonly router: Address
  constructor(options: {
    tokenPriceWatcher: TokenPriceWatcher
    tokenDecimalsCache: TokenDecimalsCache
    quoteSimulator: QuoteSimulator
    executor: Address
    router: Address
  }) {
    this.quoteSimulator = options.quoteSimulator
    this.tokenPriceWatcher = options.tokenPriceWatcher
    this.tokenDecimalsCache = options.tokenDecimalsCache
    this.executor = options.executor
    this.router = options.router
  }
  async processQuotes(
    params: ProcessQuotesParams,
  ): SafePromise<QuoteProcessingResult> {
    const { quotes, tokenIn, tokenOut, to, maxSlippage, amount, referralCode } =
      params

    // Step 1: Filter quotes with execution data
    const quotesWithExecutionData = this.filterQuotesWithExecutionData(quotes)

    if (quotesWithExecutionData.length === 0) {
      logger.warning('No quotes with execution data found')
      return safeResult({
        processedQuotes: [],
        competitorOneQuote: 0n,
        competitorTwoQuote: 0n,
      })
    }

    // Step 2: Calculate competitor quotes
    const { competitorOneQuote, competitorTwoQuote } =
      this.calculateCompetitorQuotes(quotesWithExecutionData)

    // Step 3: Wrap calldata for initial execution
    const wrappedQuoteResults = this.wrapQuotesCalldata(
      {
        quotes: quotesWithExecutionData,
        amount,
        tokenIn,
        tokenOut,
        to,
        maxSlippage,
        competitorOneQuote,
        competitorTwoQuote,
        referralCode,
      },
      true,
    )

    const wrappedQuotes: WrappedQuote[] = []
    const wrappedQuoteErrors: Error[] = []

    for (const [error, quote] of wrappedQuoteResults) {
      if (error) {
        wrappedQuoteErrors.push(error)
      } else {
        wrappedQuotes.push(quote)
      }
    }

    if (wrappedQuoteErrors.length > 0) {
      logger.warning(
        `${wrappedQuoteErrors.length} quote calldata wrapping failed:`,
        wrappedQuoteErrors.map((error) => error.message),
      )
      if (quotes.length === 1) {
        return safeError(wrappedQuoteErrors[0])
      }
    }

    // Step 4: Simulate execution
    const [simulationError, simulationResults] =
      await this.quoteSimulator.simulateQuotesWithOutput(
        wrappedQuotes,
        tokenIn,
        tokenOut,
        amount,
      )
    if (simulationError) {
      return safeError(simulationError)
    }

    // Log simulation errors but continue processing
    if (simulationResults.unsuccessful.length > 0) {
      logger.error('Simulation errors', {
        simulationErrors: simulationResults.unsuccessful.map(
          (error) => error.message,
        ),
      })
      if (quotes.length === 1) {
        return safeError(simulationResults.unsuccessful[0])
      }
    }

    // Continue even if some simulations failed, as long as we have some successful ones
    if (simulationResults.successful.length === 0) {
      return safeError(new Error('All quote simulations failed'))
    }

    // Step 5: Calculate price impact for all quotes
    const priceImpactResults = await Promise.all(
      this.calculatePriceImpactAndSlippage({
        quotes: simulationResults.successful,
        tokenIn,
        tokenOut,
        tokenPriceWatcher: this.tokenPriceWatcher,
        tokenDecimalsCache: this.tokenDecimalsCache,
        maxSlippage: params.maxSlippage,
      }),
    )

    const quotesWithPriceImpact: SimulatedQuoteWithPriceImpact[] = []
    const priceImpactErrors: Error[] = []

    for (const [error, result] of priceImpactResults) {
      if (error) {
        priceImpactErrors.push(error)
      } else {
        quotesWithPriceImpact.push(result as SimulatedQuoteWithPriceImpact) // in this method quotes are always simulated, so its safe to cast
      }
    }

    if (priceImpactErrors.length > 0) {
      logger.warning(
        `${priceImpactErrors.length} quote price impact calculations failed:`,
        priceImpactErrors.map((error) => error.message),
      )
      if (quotes.length === 1) {
        return safeError(priceImpactErrors[0])
      }
    }

    if (quotesWithPriceImpact.length === 0) {
      return safeError(new Error('All quote price impact calculations failed'))
    }

    // Step 6: Finalize calldata with simulation results (handle oogaBooga updates + rewrapping)
    const finalizeResults = this.finalizeCalldataWithSimulation({
      quotes: quotesWithPriceImpact,
      amount,
      tokenIn,
      tokenOut,
      to,
      maxSlippage,
      competitorOneQuote,
      competitorTwoQuote,
      referralCode,
    })

    const finalQuotes: SimulatedQuoteWithoutInternalData[] = []
    const finalizeErrors: Error[] = []

    for (const [error, result] of finalizeResults) {
      if (error) {
        finalizeErrors.push(error)
      } else {
        finalQuotes.push(result)
      }
    }

    // Log finalization errors but continue processing
    if (finalizeErrors.length > 0) {
      logger.warning(
        `${finalizeErrors.length} quote finalization calldata updates failed:`,
        finalizeErrors.map((error) => error.message),
      )
      if (quotes.length === 1) {
        return safeError(finalizeErrors[0])
      }
    }

    // Continue even if some finalizations failed, as long as we have some successful ones
    if (finalQuotes.length === 0) {
      return safeError(new Error('All quote finalizations failed'))
    }

    // Apply gas margin to all quotes at the end
    const quotesWithGasMargin = this.applyGasMarginToQuotes(finalQuotes)

    // sort quotes by simulationAmountOut, prioritizing oogaBooga when amounts are equal
    const sortedQuotes = quotesWithGasMargin.sort((a, b) => {
      const amountComparison =
        Number(b.simulationAmountOut) - Number(a.simulationAmountOut)

      // If amounts are equal, prioritize oogaBooga
      if (amountComparison === 0) {
        const aIsOogaBooga = a.aggregator === 'oogaBooga'
        const bIsOogaBooga = b.aggregator === 'oogaBooga'

        if (aIsOogaBooga && !bIsOogaBooga) return -1
        if (!aIsOogaBooga && bIsOogaBooga) return 1
      }

      return amountComparison
    })

    return safeResult({
      processedQuotes: sortedQuotes,
      competitorOneQuote,
      competitorTwoQuote,
    })
  }

  async processQuotesWithoutSimulation(
    params: ProcessQuotesParams,
  ): SafePromise<QuoteProcessingResultNoSimulation> {
    const { quotes, tokenIn, tokenOut, to, maxSlippage, amount, referralCode } =
      params

    // Filter quotes with execution data
    const quotesWithExecutionData = this.filterQuotesWithExecutionData(quotes)

    if (quotesWithExecutionData.length === 0) {
      logger.warning('No quotes with execution data found')
      return safeResult({
        processedQuotes: [],
        competitorOneQuote: 0n,
        competitorTwoQuote: 0n,
      })
    }

    // Calculate competitor quotes
    const { competitorOneQuote, competitorTwoQuote } =
      this.calculateCompetitorQuotes(quotesWithExecutionData)

    //  Wrap calldata for initial execution
    const wrappedQuoteResults = this.wrapQuotesCalldata(
      {
        quotes: quotesWithExecutionData,
        amount,
        tokenIn,
        tokenOut,
        to,
        maxSlippage,
        competitorOneQuote,
        competitorTwoQuote,
        referralCode,
      },
      false,
    )

    const wrappedQuotes: WrappedQuote[] = []
    const wrappedQuoteErrors: Error[] = []

    for (const [error, quote] of wrappedQuoteResults) {
      if (error) {
        wrappedQuoteErrors.push(error)
      } else {
        wrappedQuotes.push(quote)
      }
    }

    if (wrappedQuoteErrors.length > 0) {
      logger.warning(
        `${wrappedQuoteErrors.length} quote calldata wrapping failed:`,
        wrappedQuoteErrors.map((error) => error.message),
      )
      if (quotes.length === 1) {
        return safeError(wrappedQuoteErrors[0])
      }
    }

    // Calculate price impact for all quotes
    const priceImpactResults = await Promise.all(
      this.calculatePriceImpactAndSlippage({
        quotes: wrappedQuotes,
        tokenIn,
        tokenOut,
        tokenPriceWatcher: this.tokenPriceWatcher,
        tokenDecimalsCache: this.tokenDecimalsCache,
        maxSlippage: params.maxSlippage,
      }),
    )

    const quotesWithPriceImpact: WrappedQuoteWithPriceImpact[] = []
    const priceImpactErrors: Error[] = []

    for (const [error, result] of priceImpactResults) {
      if (error) {
        priceImpactErrors.push(error)
      } else {
        quotesWithPriceImpact.push(result)
      }
    }

    if (priceImpactErrors.length > 0) {
      logger.warning(
        `${priceImpactErrors.length} quote price impact calculations failed:`,
        priceImpactErrors.map((error) => error.message),
      )
      if (quotes.length === 1) {
        return safeError(priceImpactErrors[0])
      }
    }

    if (quotesWithPriceImpact.length === 0) {
      return safeError(new Error('All quote price impact calculations failed'))
    }

    // sort quotes by simulationAmountOut, prioritizing oogaBooga when amounts are equal
    const sortedQuotes = quotesWithPriceImpact.sort((a, b) => {
      const amountComparison = Number(b.amountOut) - Number(a.amountOut)

      // If amounts are equal, prioritize oogaBooga
      if (amountComparison === 0) {
        const aIsOogaBooga = a.aggregator === 'oogaBooga'
        const bIsOogaBooga = b.aggregator === 'oogaBooga'

        if (aIsOogaBooga && !bIsOogaBooga) return -1
        if (!aIsOogaBooga && bIsOogaBooga) return 1
      }

      return amountComparison
    })

    return safeResult({
      processedQuotes: sortedQuotes,
      competitorOneQuote,
      competitorTwoQuote,
    })
  }

  private filterQuotesWithExecutionData(
    quotes: SuccessfulQuote[],
  ): SuccessfulQuote[] {
    return quotes.filter((quote) => quote.internalData)
  }

  private calculateCompetitorQuotes(quotes: SuccessfulQuote[]): {
    competitorOneQuote: bigint
    competitorTwoQuote: bigint
  } {
    const sortedQuotes = quotes.sort(
      (a, b) => Number(b.amountOut) - Number(a.amountOut),
    )

    const competitorOneQuote = sortedQuotes[0]?.amountOut || 0n
    const competitorTwoQuote =
      quotes.length > 1 ? sortedQuotes[1]?.amountOut || 0n : 0n

    return { competitorOneQuote, competitorTwoQuote }
  }

  private wrapQuotesCalldata(
    params: {
      quotes: SuccessfulQuote[]
      amount: bigint
      tokenIn: Address
      tokenOut: Address
      to: Address
      maxSlippage: number
      competitorOneQuote: bigint
      competitorTwoQuote: bigint
      referralCode?: number
    },
    isSimulate: boolean,
  ): Safe<WrappedQuote>[] {
    const { quotes, ...wrapParams } = params

    const wrappedQuotes = quotes.map((quote) => {
      const [wrappedQuoteError, wrappedQuote] = wrapQuoteCalldata(
        {
          amountIn: wrapParams.amount,
          quote,
          tokenIn: wrapParams.tokenIn,
          tokenOut: wrapParams.tokenOut,
          to: wrapParams.to,
          maxSlippage: wrapParams.maxSlippage,
          competitorOneQuote: wrapParams.competitorOneQuote,
          competitorTwoQuote: wrapParams.competitorTwoQuote,
          referralCode: wrapParams.referralCode,
          executor: this.executor,
          routerAddr: this.router,
          aggregatorType: AGGREGATOR_TYPE_MAP[quote.aggregator],
          aggregatorCommandCode: AGGREGATOR_COMMAND_CODE,
        },
        isSimulate,
      )

      if (wrappedQuoteError) {
        return safeError(wrappedQuoteError) as Safe<WrappedQuote>
      }

      return safeResult(wrappedQuote)
    })

    return wrappedQuotes
  }

  private calculatePriceImpactAndSlippage(params: {
    quotes: SimulatedQuote[] | WrappedQuote[]
    tokenIn: Address
    tokenOut: Address
    tokenPriceWatcher: TokenPriceWatcher
    tokenDecimalsCache: TokenDecimalsCache
    maxSlippage: number
  }): SafePromise<
    SimulatedQuoteWithPriceImpact | WrappedQuoteWithPriceImpact
  >[] {
    const { quotes, tokenIn, tokenOut, tokenPriceWatcher, tokenDecimalsCache } =
      params

    const priceImpactPromises = quotes.map(
      async (
        quote,
      ): SafePromise<
        SimulatedQuoteWithPriceImpact | WrappedQuoteWithPriceImpact
      > => {
        const [priceImpactError, priceImpact] = await calculatePriceImpact(
          quote,
          tokenIn,
          tokenOut,
          tokenPriceWatcher,
          tokenDecimalsCache,
        )
        const minAmountOut = calculateSlippage(
          'simulationAmountOut' in quote
            ? quote.simulationAmountOut
            : quote.amountOut,
          params.maxSlippage,
        )

        if (priceImpactError) {
          return safeError(priceImpactError)
        }

        return safeResult({
          ...quote,
          priceImpact,
          minAmountOut,
        })
      },
    )

    return priceImpactPromises
  }

  /**
   * Finalizes calldata with simulation results - handles both oogaBooga updates and rewrapping
   */
  private finalizeCalldataWithSimulation(params: {
    quotes: SimulatedQuoteWithPriceImpact[]
    amount: bigint
    tokenIn: Address
    tokenOut: Address
    to: Address
    maxSlippage: number
    competitorOneQuote: bigint
    competitorTwoQuote: bigint
    referralCode?: number
  }): Safe<SimulatedQuoteWithoutInternalData>[] {
    const {
      quotes,
      amount,
      tokenIn,
      tokenOut,
      to,
      maxSlippage,
      competitorOneQuote,
      competitorTwoQuote,
      referralCode,
    } = params

    const finalizePromises = quotes.map(
      (quote): Safe<SimulatedQuoteWithoutInternalData> => {
        return updateCalldataWithSimulation(quote, {
          tokenIn,
          tokenOut,
          to,
          maxSlippage,
          competitorOneQuote,
          competitorTwoQuote,
          amountIn: amount,
          referralCode,
          executor: this.executor,
          routerAddr: this.router,
          aggregatorType: AGGREGATOR_TYPE_MAP[quote.aggregator],
          aggregatorCommandCode: AGGREGATOR_COMMAND_CODE,
        })
      },
    )

    return finalizePromises
  }

  /**
   * Processes a single quote through the complete pipeline including rewrapping - optimized for streaming
   */
  async processSingleQuote(
    params: ProcessSingleQuoteParams,
  ): SafePromise<SimulatedQuoteWithoutInternalData> {
    const { quote, ...processParams } = params

    const [error, result] = await this.processQuotes({
      ...processParams,
      quotes: [quote],
    })

    if (error) {
      return safeError(error)
    }

    if (!result.processedQuotes[0]) {
      return safeError(new Error('No processed quote found'))
    }

    return safeResult(
      result.processedQuotes[0] as SimulatedQuoteWithoutInternalData,
    )
  }

  /**
   * Applies gas margin to quotes
   */
  applyGasMarginToQuotes(
    quotes: SimulatedQuoteWithoutInternalData[],
  ): SimulatedQuoteWithoutInternalData[] {
    return quotes.map((quote) => ({
      ...quote,
      gas: applyGasMargin(quote.gas, GAS_MARGIN, GAS_TXN_CAP),
    }))
  }

  /**
   * Applies gas margin to a single quote
   */
  applyGasMarginToQuote(
    quote: SimulatedQuoteWithoutInternalData,
  ): SimulatedQuoteWithoutInternalData {
    return {
      ...quote,
      gas: applyGasMargin(quote.gas, GAS_MARGIN, GAS_TXN_CAP),
    }
  }

  /**
   * Removes execution data from quotes when 'to' parameter is not provided
   */
  stripExecutionData(
    quotes: WrappedQuoteWithPriceImpact[] | SimulatedQuoteWithoutInternalData[],
  ):
    | WrappedQuoteWithoutInternalDataAndExecutionData[]
    | SimulatedQuoteWithoutInternalDataAndExecutionData[] {
    return quotes.map((quote) => this.stripExecutionDataSingleQuote(quote)) as
      | WrappedQuoteWithoutInternalDataAndExecutionData[]
      | SimulatedQuoteWithoutInternalDataAndExecutionData[]
  }

  stripExecutionDataSingleQuote(
    quote: WrappedQuoteWithPriceImpact | SimulatedQuoteWithoutInternalData,
  ):
    | WrappedQuoteWithoutInternalDataAndExecutionData
    | SimulatedQuoteWithoutInternalDataAndExecutionData {
    const { routerAddr: _, calldata: __, ...quoteWithoutExecutionData } = quote
    return quoteWithoutExecutionData
  }
}
