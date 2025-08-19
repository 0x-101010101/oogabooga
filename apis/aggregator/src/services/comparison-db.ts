import { Database } from 'bun:sqlite'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { logger } from '@oogabooga/core/logger'
import type { Address } from 'viem'
import type { ComparisonResult } from '../handlers/compare'

export interface ComparisonRecord {
  id: number
  timestamp: string
  tokenIn: Address
  tokenOut: Address
  amount: string
  to?: Address
  maxSlippage: number
  oogaBoogaAmountOut: string
  kyberSwapAmountOut: string
  bestPrice: 'oogaBooga' | 'kyberSwap' | 'equal' | 'none'
  priceDifference: string
  priceDifferencePercentage: number
}

export class ComparisonDatabase {
  private db!: Database

  constructor() {
    // Initialize database synchronously
    this.initDatabase()
  }

  private ensureDataDirectory(): void {
    const dbPath = './data/comparisons.db'
    const dbDir = dirname(dbPath)

    try {
      if (!existsSync(dbDir)) {
        mkdirSync(dbDir, { recursive: true })
      }
    } catch (error) {
      logger.error('Failed to create data directory', error)
      throw error
    }
  }

  private initDatabase(): void {
    this.ensureDataDirectory()

    this.db = new Database('./data/comparisons.db')

    // Create the comparisons table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS comparisons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        tokenIn TEXT NOT NULL,
        tokenOut TEXT NOT NULL,
        amount TEXT NOT NULL,
        to_address TEXT,
        maxSlippage REAL NOT NULL,
        oogaBoogaAmountOut TEXT NOT NULL,
        kyberSwapAmountOut TEXT NOT NULL,
        bestPrice TEXT NOT NULL,
        priceDifference TEXT NOT NULL,
        priceDifferencePercentage REAL NOT NULL
      )
    `)

    // Create indexes for better query performance
    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_comparisons_timestamp ON comparisons(timestamp)
    `)
    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_comparisons_tokens ON comparisons(tokenIn, tokenOut)
    `)
    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_comparisons_best_price ON comparisons(bestPrice)
    `)

    logger.info('Comparison database initialized')
  }

  public saveComparison(
    params: {
      tokenIn: Address
      tokenOut: Address
      amount: bigint
      to?: Address
      maxSlippage: number
    },
    result: ComparisonResult,
  ): void {
    try {
      const timestamp = new Date().toISOString()

      this.db.run(
        `
        INSERT INTO comparisons (
          timestamp,
          tokenIn,
          tokenOut,
          amount,
          to_address,
          maxSlippage,
          oogaBoogaAmountOut,
          kyberSwapAmountOut,
          bestPrice,
          priceDifference,
          priceDifferencePercentage
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          timestamp,
          params.tokenIn,
          params.tokenOut,
          params.amount.toString(),
          params.to || null,
          params.maxSlippage,
          result.comparison.oogaBoogaAmountOut.toString(),
          result.comparison.kyberSwapAmountOut.toString(),
          result.comparison.bestPrice,
          result.comparison.priceDifference.toString(),
          result.comparison.priceDifferencePercentage,
        ],
      )

      logger.debug('Comparison saved to database', {
        timestamp,
        tokenIn: params.tokenIn,
        tokenOut: params.tokenOut,
        bestPrice: result.comparison.bestPrice,
      })
    } catch (error) {
      logger.error('Failed to save comparison to database', error)
    }
  }

  public getRecentComparisons(limit = 100): ComparisonRecord[] {
    return this.db
      .query(`
      SELECT * FROM comparisons 
      ORDER BY timestamp DESC 
      LIMIT ?
    `)
      .all(limit) as ComparisonRecord[]
  }

  public getComparisonsByTokens(
    tokenIn: Address,
    tokenOut: Address,
    limit = 50,
  ): ComparisonRecord[] {
    return this.db
      .query(`
      SELECT * FROM comparisons 
      WHERE tokenIn = ? AND tokenOut = ?
      ORDER BY timestamp DESC 
      LIMIT ?
    `)
      .all(tokenIn, tokenOut, limit) as ComparisonRecord[]
  }

  public getComparisonsByBestPrice(
    bestPrice: 'oogaBooga' | 'kyberSwap' | 'equal',
    limit = 50,
  ): ComparisonRecord[] {
    return this.db
      .query(`
      SELECT * FROM comparisons 
      WHERE bestPrice = ?
      ORDER BY timestamp DESC 
      LIMIT ?
    `)
      .all(bestPrice, limit) as ComparisonRecord[]
  }

  public getComparisonStats(): {
    totalComparisons: number
    oogaBoogaWins: number
    kyberSwapWins: number
    equalPrices: number
    averagePriceDifference: number
  } {
    const totalComparisons = (
      this.db.query('SELECT COUNT(*) as count FROM comparisons').get() as {
        count: number
      }
    ).count

    const oogaBoogaWins = (
      this.db
        .query(
          "SELECT COUNT(*) as count FROM comparisons WHERE bestPrice = 'oogaBooga'",
        )
        .get() as { count: number }
    ).count

    const kyberSwapWins = (
      this.db
        .query(
          "SELECT COUNT(*) as count FROM comparisons WHERE bestPrice = 'kyberSwap'",
        )
        .get() as { count: number }
    ).count

    const equalPrices = (
      this.db
        .query(
          "SELECT COUNT(*) as count FROM comparisons WHERE bestPrice = 'equal'",
        )
        .get() as { count: number }
    ).count

    const averagePriceDifference =
      (
        this.db
          .query(
            'SELECT AVG(priceDifferencePercentage) as avg FROM comparisons WHERE priceDifferencePercentage > 0',
          )
          .get() as { avg: number | null }
      ).avg || 0

    return {
      totalComparisons,
      oogaBoogaWins,
      kyberSwapWins,
      equalPrices,
      averagePriceDifference,
    }
  }

  public close(): void {
    this.db.close()
  }
}
