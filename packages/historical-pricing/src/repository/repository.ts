import { logger } from '@oogabooga/core/logger'
import { type Db, createHistoricalPricingDb, eq } from '@oogabooga/database'
import {
  type PoolData,
  type PriceDataEntry,
  pools,
  priceData,
} from '@oogabooga/database/src/schema/historical-pricing-schema'
import type { Address } from 'viem'

export class PriceHistoryRepository {
  private readonly db: ReturnType<typeof createHistoricalPricingDb>

  constructor(dbUrl: string) {
    this.db = createHistoricalPricingDb(dbUrl)
  }

  // Adds multiple price records for an asset
  public addMultipleTablesData = async (dataForTables: {
    pools: PoolData[]
    priceData: PriceDataEntry[]
  }) => {
    try {
      await this.db.transaction(async (tx) => {
        const poolInsertPromises = dataForTables.pools.map((poolData) =>
          tx.insert(pools).values(poolData),
        )
        const priceDataInsertPromises = dataForTables.priceData.map(
          (priceDataEntry) => tx.insert(priceData).values(priceDataEntry),
        )

        const allInsertPromises = [
          ...poolInsertPromises,
          ...priceDataInsertPromises,
        ]
        await Promise.all(allInsertPromises)

        logger.info(
          '[PriceHistoryRepository] [addMany]: Successfully inserted data into multiple tables.',
        )
      })
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addMany]: Transaction failed, tx rolled back: => ${error}`,
      )
    }
  }

  public addPoolAndPriceData = async (pool: PoolData, data: PriceDataEntry) => {
    try {
      await this.db.transaction(async (tx) => {
        const insertPoolResult = await tx
          .insert(pools)
          .values(pool)
          .returning({ id: pools.id })

        const poolId = insertPoolResult[0]?.['id']

        if (!poolId) {
          throw new Error('Failed to insert pool')
        }

        const priceDataWithPoolId = { ...data, id: poolId }
        await tx.insert(priceData).values(priceDataWithPoolId)
        logger.info(
          '[PriceHistoryRepository] [addPool]: Successfully added pool and price data.',
        )
      })
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addPool]: Error inserting pool and price data, tx rolled back: => ${error}`,
      )
    }
  }

  public addPriceDataToExistingPool = async (
    id: Address,
    data: PriceDataEntry,
  ) => {
    try {
      await this.db.transaction(async (tx) => {
        const pool = await tx
          .select()
          .from(pools)
          .where(eq(pools.address, id))
          .limit(1)

        if (pool.length === 0) {
          throw new Error(`Pool with address ${id} not found`)
        }

        const poolId = pool[0]?.['id']
        const priceDataWithPoolId = { ...data, id: poolId }
        await tx.insert(priceData).values(priceDataWithPoolId)

        logger.info(
          `[PriceHistoryRepository] [addPrice]: Successfully added price data for pool ${id}`,
        )
      })
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addPrice]: Error inserting price data for pool ${id}, -> ${error}:`,
        error,
      )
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
