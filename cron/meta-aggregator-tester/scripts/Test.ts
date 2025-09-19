import { Database } from 'bun:sqlite'
import { treaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import type { QuoteFetcher, QuoteProcessor } from '@oogabooga/meta'
import type { SimulatedQuoteWithoutInternalData } from '@oogabooga/meta/types'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'
import { type Address, isAddressEqual, parseUnits } from 'viem'
import { getConnector, OOGA_DEPLOYER, SLEEP_INTERVAL_MS } from '../config'

interface QuoteResult {
  aggregator: string
  amountIn: bigint
  amountOut: bigint
  simulationAmountOut: bigint
  priceImpact: number | null
  fee: bigint
  gas: bigint
  value: bigint
  status: string
}

interface TestResult {
  id?: number
  token_symbol: string
  token_address: string
  timestamp: string
  total_aggregators: number
  successful_count: number
  error_count: number
  success_rate: number
  results: string // JSON string of QuoteResult[]
  errors: string // JSON string of error details
}

export class MetaAggregatorTester {
  chainId: 999 | 80094
  private tokenListClient: ReturnType<typeof treaty<TokenListAPI>>
  private readonly fixedTokenOut = '0xb8ce59fc3717ada4c02eadf9682a9e934f625ebb'
  private db: Database
  private quoteFetcher: QuoteFetcher
  private quoteProcessor: QuoteProcessor
  constructor(options: {
    chainId: 999 | 80094
    tokenListUrl: string
    quoteFetcher: QuoteFetcher
    quoteProcessor: QuoteProcessor
  }) {
    this.chainId = options.chainId
    this.tokenListClient = treaty<TokenListAPI>(options.tokenListUrl)
    this.quoteFetcher = options.quoteFetcher
    this.quoteProcessor = options.quoteProcessor

    // Initialize SQLite database
    this.db = new Database('aggregator-test-results.db')
    this.initializeDatabase()
  }

  private initializeDatabase() {
    // Create table for storing test results
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS test_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token_symbol TEXT NOT NULL,
        token_address TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        total_aggregators INTEGER NOT NULL,
        successful_count INTEGER NOT NULL,
        error_count INTEGER NOT NULL,
        success_rate REAL NOT NULL,
        results TEXT NOT NULL,
        errors TEXT NOT NULL
      )
    `)

    // Create index for faster queries
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_token_symbol ON test_results(token_symbol);
      CREATE INDEX IF NOT EXISTS idx_timestamp ON test_results(timestamp);
    `)

    logger.info('Database initialized successfully')
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, ms)
    })
  }

  async start() {
    logger.info(
      `Starting aggregator tester with ${SLEEP_INTERVAL_MS}ms sleep interval`,
    )
    const tokenList = await this.tokenListClient['token-list'].tokens.get({
      query: {
        chainId: this.chainId,
      },
    })

    if (!tokenList.data) {
      throw new Error('No tokens found')
    }

    logger.info(`Found ${tokenList.data.length} tokens to test`)
    logger.info(`Fixed tokenOut address: ${this.fixedTokenOut}`)

    // Test each token in the list as tokenIn
    for (let i = 0; i < tokenList.data.length; i++) {
      const tokenIn = tokenList.data[i]

      // Skip if tokenIn is the same as tokenOut
      if (isAddressEqual(tokenIn.address, this.fixedTokenOut)) {
        logger.info(`Skipping ${tokenIn.symbol} as it's the same as tokenOut`)
        continue
      }

      logger.info(
        `Testing token ${i + 1}/${tokenList.data.length}: ${tokenIn.symbol} -> tokenOut`,
      )

      try {
        const results = await this.getSwapQuotes(tokenIn)
        this.storeTestResults(tokenIn, results)
      } catch (error) {
        logger.error('Failed to get swap quotes', {
          token: tokenIn.symbol,
          error: error instanceof Error ? error.message : error,
        })

        // Store error result
        this.storeTestResults(tokenIn, {
          successful: [],
          errors: [
            {
              aggregator: 'system',
              message: error instanceof Error ? error.message : 'Unknown error',
            },
          ],
          totalAggregators: 0,
        })
      }

      // Sleep between tests
      if (i < tokenList.data.length - 1) {
        await this.sleep(SLEEP_INTERVAL_MS)
      }
    }

    logger.info('Completed testing all tokens')
    this.closeDatabase()
  }

  private async getSwapQuotes(tokenIn: {
    symbol: string
    address: Address
    decimals: number
  }): Promise<{
    successful: QuoteResult[]
    errors: Array<{ aggregator: string; message: string }>
    totalAggregators: number
  }> {
    const selectedAggregators = [
      'hyperBloom',
      'liquidSwap',
      'openOcean',
      'kyberSwap',
      'oogaBooga',
      'lifi',
      'bebop',
      'gluex',
      'enso',
      'eisen',
    ] as const

    logger.info(`Getting swap quotes for ${tokenIn.symbol} -> tokenOut`, {
      aggregators: selectedAggregators,
      expectedCount: selectedAggregators.length,
    })

    try {
      const amount = parseUnits('1', tokenIn.decimals)
      const tokenOut = this.fixedTokenOut
      const maxSlippage = 0.05

      // Step 1: Fetch quotes from all aggregators
      const quotes = await this.quoteFetcher.fetchQuotes({
        tokenIn: tokenIn.address,
        tokenOut,
        amount,
        maxSlippage,
        oogaBoogaConnector: getConnector(this.chainId, 'oogaBooga')!,
        alwaysIncludeOogaBooga: true,
        connectors: selectedAggregators
          .map((id) => getConnector(this.chainId, id))
          .filter((a) => a !== undefined)
          .filter((a) => a.name !== 'oogaBooga'),
        internalHealthCheckScriptDelay: 10_000,
        timeout: 10_000,
        referralCode: 0,
      })

      // Step 2: Process quotes through the complete pipeline
      const [processError, processResult] =
        await this.quoteProcessor.processQuotes({
          quotes,
          tokenIn: tokenIn.address,
          tokenOut,
          to: OOGA_DEPLOYER,
          maxSlippage,
          amount,
        })

      if (processError) {
        return {
          successful: [],
          errors: [
            {
              aggregator: 'system',
              message:
                processError instanceof Error
                  ? processError.message
                  : 'Unknown error',
            },
          ],
          totalAggregators: selectedAggregators.length,
        }
      }

      const { processedQuotes } = processResult

      // Convert processed quotes to QuoteResult format
      const successful: QuoteResult[] = []
      const errors: Array<{ aggregator: string; message: string }> = []

      if (Array.isArray(processedQuotes)) {
        for (const quote of processedQuotes) {
          const simulatedQuote = quote as SimulatedQuoteWithoutInternalData
          if (quote.status === 'Success') {
            successful.push({
              aggregator: simulatedQuote.aggregator,
              amountIn: simulatedQuote.amountIn,
              amountOut: simulatedQuote.amountOut,
              simulationAmountOut: simulatedQuote.simulationAmountOut,
              priceImpact: simulatedQuote.priceImpact,
              fee: simulatedQuote.fee,
              gas: simulatedQuote.gas,
              value: simulatedQuote.value,
              status: simulatedQuote.status,
            })
          } else {
            errors.push({
              aggregator: quote.aggregator || 'unknown',
              message: 'Quote processing failed',
            })
          }
        }
      }

      // Check for missing aggregators (those that didn't respond)
      const respondedAggregators = new Set(successful.map((r) => r.aggregator))
      const missingAggregators = selectedAggregators.filter(
        (agg) => !respondedAggregators.has(agg),
      )

      for (const missingAgg of missingAggregators) {
        errors.push({
          aggregator: missingAgg,
          message: 'No response received',
        })
      }

      logger.info(`Swap quotes received for ${tokenIn.symbol}`, {
        successful: successful.length,
        errors: errors.length,
        total: successful.length + errors.length,
      })

      return {
        successful,
        errors,
        totalAggregators: selectedAggregators.length,
      }
    } catch (error) {
      logger.error('Failed to fetch swap quotes', {
        error: error instanceof Error ? error.message : error,
        tokenPair: `${tokenIn.symbol} -> tokenOut`,
      })
      throw error
    }
  }

  private storeTestResults(
    tokenIn: { symbol: string; address: string; decimals: number },
    results: {
      successful: QuoteResult[]
      errors: Array<{ aggregator: string; message: string }>
      totalAggregators: number
    },
  ) {
    const successCount = results.successful.length
    const errorCount = results.errors.length
    const successRate =
      results.totalAggregators > 0
        ? (successCount / results.totalAggregators) * 100
        : 0

    const testResult: TestResult = {
      token_symbol: tokenIn.symbol,
      token_address: tokenIn.address,
      timestamp: new Date().toISOString(),
      total_aggregators: results.totalAggregators,
      successful_count: successCount,
      error_count: errorCount,
      success_rate: successRate,
      results: JSON.stringify(
        results.successful.map((r) => ({
          ...r,
          amountIn: r.amountIn.toString(),
          amountOut: r.amountOut.toString(),
          simulationAmountOut: r.simulationAmountOut.toString(),
          fee: r.fee.toString(),
          gas: r.gas.toString(),
          value: r.value.toString(),
        })),
      ),
      errors: JSON.stringify(results.errors),
    }

    try {
      const stmt = this.db.prepare(`
        INSERT INTO test_results (
          token_symbol, token_address, timestamp, total_aggregators,
          successful_count, error_count, success_rate, results, errors
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)

      stmt.run(
        testResult.token_symbol,
        testResult.token_address,
        testResult.timestamp,
        testResult.total_aggregators,
        testResult.successful_count,
        testResult.error_count,
        testResult.success_rate,
        testResult.results,
        testResult.errors,
      )

      logger.info(`Test results stored for ${tokenIn.symbol}:`, {
        token: tokenIn.symbol,
        totalAggregators: results.totalAggregators,
        successful: successCount,
        errors: errorCount,
        successRate: `${successRate.toFixed(1)}%`,
      })

      if (results.successful.length > 0) {
        logger.info(`Successful quotes for ${tokenIn.symbol}:`, {
          aggregators: results.successful.map((r) => r.aggregator),
        })
      }

      if (results.errors.length > 0) {
        logger.error(`Error quotes for ${tokenIn.symbol}:`, {
          count: results.errors.length,
          aggregators: results.errors.map((r) => r.aggregator),
        })
      }

      logger.info(`--- End results for ${tokenIn.symbol} ---`)
    } catch (error) {
      logger.error('Failed to store test results in database', {
        error: error instanceof Error ? error.message : error,
        token: tokenIn.symbol,
      })
    }
  }

  private closeDatabase() {
    try {
      this.db.close()
      logger.info('Database connection closed successfully')
    } catch (error) {
      logger.error('Failed to close database connection', {
        error: error instanceof Error ? error.message : error,
      })
    }
  }

  // Utility method to query results from database
  getStoredResults(tokenSymbol?: string, limit = 100) {
    try {
      let query = 'SELECT * FROM test_results'
      const params: (string | number)[] = []

      if (tokenSymbol) {
        query += ' WHERE token_symbol = ?'
        params.push(tokenSymbol)
      }

      query += ' ORDER BY timestamp DESC LIMIT ?'
      params.push(limit)

      const stmt = this.db.prepare(query)
      const results = stmt.all(...params) as TestResult[]

      return results.map((row) => ({
        ...row,
        results: JSON.parse(row.results),
        errors: JSON.parse(row.errors),
      }))
    } catch (error) {
      logger.error('Failed to query stored results', {
        error: error instanceof Error ? error.message : error,
      })
      return []
    }
  }

  // Utility method to get summary statistics
  getSummaryStats() {
    try {
      const stmt = this.db.prepare(`
        SELECT
          COUNT(*) as total_tests,
          AVG(success_rate) as avg_success_rate,
          AVG(successful_count) as avg_successful_count,
          AVG(error_count) as avg_error_count,
          MIN(timestamp) as earliest_test,
          MAX(timestamp) as latest_test
        FROM test_results
      `)

      return stmt.get() as {
        total_tests: number
        avg_success_rate: number
        avg_successful_count: number
        avg_error_count: number
        earliest_test: string
        latest_test: string
      } | null
    } catch (error) {
      logger.error('Failed to get summary statistics', {
        error: error instanceof Error ? error.message : error,
      })
      return null
    }
  }
}
