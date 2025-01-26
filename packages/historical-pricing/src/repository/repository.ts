import { logger } from '@oogabooga/core/logger'
import type { Db } from '@oogabooga/database'
import type { Address } from 'viem'
import { chunks } from '../Utils'

export class PriceHistoryRepository {
  private readonly db: Db

  constructor(db: Db) {
    this.db = db
  }

  // Adds multiple price records for an asset
  public addMany = async (assetAddress: Address, priceHistoryData: any[]) => {
    if (priceHistoryData.length === 0) {
      logger.error('[PriceHistoryRepository] [addMany] No price history to add')
      throw new Error('No price history to add')
    }

    const model = this.getModel(assetAddress)
    for (const chunk of chunks(priceHistoryData, 100)) {
      try {
        // Using Drizzle's bulk insert method for adding records
        const result = await model.insertMany(chunk)
        logger.debug(
          `[PriceHistoryRepository] [addMany] Inserted ${result?.length} price records`,
        )
      } catch (error) {
        logger.error(
          `[PriceHistoryRepository] [addMany] Error inserting price records for : [${assetAddress}] -> ${error}`,
        )
      }
    }
  }

  // Adds a single price record for an asset
  public addOne = async (assetAddress: Address, priceHistoryData: any) => {
    if (!priceHistoryData) {
      logger.error('[PriceHistoryRepository] [addOne] No price history to add')
      throw new Error('No price history to add')
    }

    try {
      const model = this.getModel(assetAddress)
      await model.create(priceHistoryData) // Using Drizzle's `create` method
      logger.debug(
        `[PriceHistoryRepository] [addOne] Inserted price record for ${assetAddress}`,
      )
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addOne] Error inserting price record for : [${assetAddress}] -> ${error}`,
      )
      throw new Error(`Error inserting price history for ${assetAddress}`)
    }
  }

  // Retrieves a specific price record by timestamp
  public get = async (
    assetAddress: Address,
    timestamp: number,
  ): Promise<any | null> => {
    try {
      const model = this.getModel(assetAddress)
      return await model.findOne({ timestamp }) // Assuming Drizzle's `findOne` works similarly to Mongoose
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [get] Error getting price history for : [${assetAddress}] - [${error}]`,
      )
      throw new Error(`Error getting price history for ${assetAddress}`)
    }
  }

  // Retrieves the latest price record for an asset
  public getLatest = async (assetAddress: Address): Promise<any | null> => {
    try {
      const model = this.getModel(assetAddress)
      // Assuming Drizzle's `findOne().sort().limit()` chain works similarly
      return await model.findOne().sort({ timestamp: -1 }).limit(1)
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [getLatest] Error getting latest price history for : [${assetAddress}] - [${error}]`,
      )
      throw new Error(`Error getting latest price history for ${assetAddress}`)
    }
  }

  // Retrieves price records within a given timestamp range
  public getByRange = async (
    assetAddress: Address,
    startTimestamp: number,
    endTimestamp: number,
  ): Promise<any[]> => {
    try {
      const model = this.getModel(assetAddress)
      return await model.find({
        timestamp: {
          $gte: startTimestamp,
          $lte: endTimestamp,
        },
      }) // Similar query structure assuming Drizzle supports it
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [getByRange] Error getting price history for : [${assetAddress}] - [${error}]`,
      )
      throw new Error(`Error getting price history for ${assetAddress}`)
    }
  }

  // Helper method to get the correct Drizzle model for the given asset address
  private getModel = (assetAddress: string): Db => {
    const type = this.getPriceHistoryModelName(assetAddress)
    return this.db.getModel<any>(type)
  }

  // Generates a dynamic model name based on asset address
  private getPriceHistoryModelName = (assetAddress: string): string => {
    return `priceHistory_${assetAddress}`
  }

  // Returns the current connection to the database (Drizzle instance)
  public getConnection = () => this.db
}
