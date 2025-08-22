import {
  type Safe,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { Address } from 'viem'
import { GAS_MARGIN, GAS_TXN_CAP } from '../config'
import type { SuccessfulQuote } from '../connectors'
import { applyGasMargin } from '../services/gas'
import { simulateQuotesWithOutput } from '../services/quote-simulator'
import {
  calculatePriceImpact,
  type QuoteWithPriceImpact,
  type SimulatedQuote,
  updateCalldataWithSimulation,
  type WrappedQuote,
  type WrappedQuoteWithPriceImpact,
  wrapQuoteCalldata,
} from '../utils'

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
  processedQuotes: WrappedQuoteWithPriceImpact[]
  competitorOneQuote: bigint
  competitorTwoQuote: bigint
}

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
    const wrappedQuoteResults = this.wrapQuotesCalldata({
      quotes: quotesWithExecutionData,
      amount,
      tokenIn,
      tokenOut,
      to,
      maxSlippage,
      competitorOneQuote,
      competitorTwoQuote,
      referralCode,
    })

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
      logger.warning('Failed to wrap quotes calldata', wrappedQuoteErrors)
      if (quotes.length === 1) {
        return safeError(wrappedQuoteErrors[0])
      }
    }

    // Step 4: Simulate execution
    const simulationResults = await this.simulateQuotes({
      quotes: wrappedQuotes,
      tokenIn,
      tokenOut,
      amount,
    })

    const simulatedQuotes: SimulatedQuote[] = []
    const simulationErrors: Error[] = []

    for (const [error, result] of simulationResults) {
      if (error) {
        simulationErrors.push(error)
      } else {
        simulatedQuotes.push(result)
      }
    }

    // Log simulation errors but continue processing
    if (simulationErrors.length > 0) {
      logger.error('Simulation errors', {
        simulationErrors: simulationErrors.map((error) => error.message),
      })
      if (quotes.length === 1) {
        return safeError(simulationErrors[0])
      }
    }

    // Continue even if some simulations failed, as long as we have some successful ones
    if (simulatedQuotes.length === 0) {
      return safeError(new Error('All quote simulations failed'))
    }

    // Step 5: Calculate price impact for all quotes
    const priceImpactResults = await Promise.all(
      this.calculatePriceImpact({
        quotes: simulatedQuotes,
        tokenIn,
        tokenOut,
      }),
    )

    const quotesWithPriceImpact: QuoteWithPriceImpact[] = []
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
        JSON.stringify(priceImpactErrors),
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

    const finalQuotes: WrappedQuoteWithPriceImpact[] = []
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
        `${finalizeErrors.length} quote finalizations failed:`,
        JSON.stringify(finalizeErrors),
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

    return safeResult({
      processedQuotes: quotesWithGasMargin,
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

  private wrapQuotesCalldata(params: {
    quotes: SuccessfulQuote[]
    amount: bigint
    tokenIn: Address
    tokenOut: Address
    to: Address
    maxSlippage: number
    competitorOneQuote: bigint
    competitorTwoQuote: bigint
    referralCode?: number
  }): Safe<WrappedQuote>[] {
    const { quotes, ...wrapParams } = params

    const wrappedQuotes = quotes.map((quote) => {
      const [wrappedQuoteError, wrappedQuote] = wrapQuoteCalldata({
        amountIn: wrapParams.amount,
        quote,
        tokenIn: wrapParams.tokenIn,
        tokenOut: wrapParams.tokenOut,
        to: wrapParams.to,
        maxSlippage: wrapParams.maxSlippage,
        competitorOneQuote: wrapParams.competitorOneQuote,
        competitorTwoQuote: wrapParams.competitorTwoQuote,
        referralCode: wrapParams.referralCode,
      })

      if (wrappedQuoteError) {
        return safeError(wrappedQuoteError) as Safe<WrappedQuote>
      }

      return safeResult(wrappedQuote)
    })

    return wrappedQuotes
  }

  private async simulateQuotes(params: {
    quotes: WrappedQuote[]
    tokenIn: Address
    tokenOut: Address
    amount: bigint
  }): Promise<Safe<SimulatedQuote>[]> {
    const { quotes, tokenIn, tokenOut, amount } = params

    const [simulationError, simulationResults] = await simulateQuotesWithOutput(
      quotes,
      tokenIn,
      tokenOut,
      amount,
    )

    if (simulationError) {
      return quotes.map((quote) =>
        safeError(
          new Error(
            `Simulation failed for ${quote.aggregator}: ${simulationError.message}`,
          ),
        ),
      )
    }

    const [errors, results] = simulationResults

    const simulationResults_safe = quotes.map(
      (quote, index): Safe<SimulatedQuote> => {
        const simulationResult = results[index]

        // Check if there's a simulation error for this specific quote
        if (errors[index]) {
          return safeError(errors[index])
        }

        if (!simulationResult || simulationResult.outputAmount === 0n) {
          return safeError(
            new Error(
              `Simulation failed for ${quote.aggregator}, output amount is zero`,
              {
                cause: simulationResult,
              },
            ),
          )
        }

        return safeResult({
          ...quote,
          gas: simulationResult.gasEstimate,
          simulationAmountOut: simulationResult.outputAmount,
        })
      },
    )

    return simulationResults_safe
  }

  private calculatePriceImpact(params: {
    quotes: SimulatedQuote[]
    tokenIn: Address
    tokenOut: Address
  }): SafePromise<QuoteWithPriceImpact>[] {
    const { quotes, tokenIn, tokenOut } = params

    const priceImpactPromises = quotes.map(
      async (quote): SafePromise<QuoteWithPriceImpact> => {
        const [priceImpactError, priceImpact] = await calculatePriceImpact(
          quote,
          tokenIn,
          tokenOut,
        )

        if (priceImpactError) {
          return safeError(priceImpactError)
        }

        return safeResult({
          ...quote,
          priceImpact,
        })
      },
    )

    return priceImpactPromises
  }

  /**
   * Finalizes calldata with simulation results - handles both oogaBooga updates and rewrapping
   */
  private finalizeCalldataWithSimulation(params: {
    quotes: QuoteWithPriceImpact[]
    amount: bigint
    tokenIn: Address
    tokenOut: Address
    to: Address
    maxSlippage: number
    competitorOneQuote: bigint
    competitorTwoQuote: bigint
    referralCode?: number
  }): Safe<WrappedQuoteWithPriceImpact>[] {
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
      (quote): Safe<WrappedQuoteWithPriceImpact> => {
        const [updateError, updateResult] = updateCalldataWithSimulation(
          quote,
          {
            tokenIn,
            tokenOut,
            to,
            maxSlippage,
            competitorOneQuote,
            competitorTwoQuote,
            amountIn: amount,
            referralCode,
          },
        )

        if (updateError) {
          return safeError(updateError)
        }

        return safeResult(updateResult)
      },
    )

    return finalizePromises
  }

  /**
   * Processes a single quote through the complete pipeline including rewrapping - optimized for streaming
   */
  async processSingleQuote(
    params: ProcessSingleQuoteParams,
  ): SafePromise<WrappedQuoteWithPriceImpact> {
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

    return safeResult(result.processedQuotes[0])
  }

  /**
   * Applies gas margin to quotes
   */
  applyGasMarginToQuotes(
    quotes: WrappedQuoteWithPriceImpact[],
  ): WrappedQuoteWithPriceImpact[] {
    return quotes.map((quote) => ({
      ...quote,
      gas: applyGasMargin(quote.gas, GAS_MARGIN, GAS_TXN_CAP),
    }))
  }

  /**
   * Applies gas margin to a single quote
   */
  applyGasMarginToQuote(
    quote: WrappedQuoteWithPriceImpact,
  ): WrappedQuoteWithPriceImpact {
    return {
      ...quote,
      gas: applyGasMargin(quote.gas, GAS_MARGIN, GAS_TXN_CAP),
    }
  }

  /**
   * Removes execution data from quotes when 'to' parameter is not provided
   */
  stripExecutionData(
    quotes: WrappedQuoteWithPriceImpact[],
  ): Omit<WrappedQuoteWithPriceImpact, 'routerAddr' | 'calldata'>[] {
    return quotes.map((quote) => {
      const {
        routerAddr: _,
        calldata: __,
        ...quoteWithoutExecutionData
      } = quote
      return quoteWithoutExecutionData
    })
  }

  stripExecutionDataSingleQuote(
    quote: WrappedQuoteWithPriceImpact,
  ): Omit<WrappedQuoteWithPriceImpact, 'routerAddr' | 'calldata'> {
    const { routerAddr: _, calldata: __, ...quoteWithoutExecutionData } = quote
    return quoteWithoutExecutionData
  }
}
