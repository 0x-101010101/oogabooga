import { logger } from '@oogabooga/core/logger'
import { createHistoricalPricingDb, eq } from '@oogabooga/database'
import { priceData } from '@oogabooga/database/src/schema/historical-pricing-schema'
import type { Address } from 'viem'
import type { PriceDataEntry } from '../types'

export class PriceHistoryRepository {
  private readonly db: ReturnType<typeof createHistoricalPricingDb>

  constructor(dbUrl: string) {
    this.db = createHistoricalPricingDb(dbUrl)
  }

  public addTablesData = async (data: PriceDataEntry[]) => {
    try {
      if (data.length === 1) {
        await this.addPoolSinglePriceData(data[0])
      } else {
        await this.addBatchPriceData(data)
      }
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addMany]: Transaction failed, tx rolled back: => ${error}`,
      )
    }
  }

  private addBatchPriceData = async (data: PriceDataEntry[]) => {
    try {
      const updatePromises = []
      const insertPromises = []

      for (const priceDataEntry of data) {
        const existingEntry = await this.db
          .select()
          .from(priceData)
          .where(eq(priceData.address, priceDataEntry.address))
          .limit(1)

        if (existingEntry.length > 0) {
          updatePromises.push(
            this.updatePriceData(existingEntry[0].id, priceDataEntry),
          )
        } else {
          insertPromises.push(this.db.insert(priceData).values(priceDataEntry))
        }
      }

      await Promise.all(updatePromises)
      await Promise.all(insertPromises)

      logger.info(
        '[PriceHistoryRepository] [addMany]: Successfully added/updated price data.',
      )
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addBatchPriceData]: Error during batch insert/update: ${error}`,
      )
      throw error
    }
  }

  private updatePriceData = async (id: string, data: PriceDataEntry) => {
    try {
      await this.db
        .update(priceData)
        .set({
          price: data.price,
          timestamp: data.timestamp,
          created_at: data.created_at,
        })
        .where(eq(priceData.id, id))

      logger.info(
        `[PriceHistoryRepository] [updatePriceData]: Successfully updated price data for ${id}`,
      )
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [updatePriceData]: Error updating price data for ${id}: ${error}`,
      )
    }
  }

  private addPoolSinglePriceData = async (data: PriceDataEntry) => {
    try {
      await this.db.transaction(async (tx) => {
        const existingEntry = await tx
          .select()
          .from(priceData)
          .where(eq(priceData.address, data.address))
          .limit(1)

        if (existingEntry.length > 0) {
          await this.updatePriceData(existingEntry[0].id, data)
        } else {
          const insertResult = await tx
            .insert(priceData)
            .values(data)
            .returning({ id: priceData.id })

          if (!insertResult[0]?.['id']) {
            throw new Error('Failed to insert price data')
          }
        }

        logger.info(
          '[PriceHistoryRepository] [addPoolSinglePriceData]: Successfully added or updated price data.',
        )
      })
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addPoolSinglePriceData]: Error inserting/updating pool and price data, tx rolled back: => ${error}`,
      )
    }
  }

  public addPriceDataToExistingPool = async (
    id: Address,
    data: PriceDataEntry,
  ) => {
    try {
      await this.db.transaction(async (tx) => {
        const existingEntry = await tx
          .select()
          .from(priceData)
          .where(eq(priceData.address, id))
          .limit(1)

        if (existingEntry.length === 0) {
          const insertResult = await tx
            .insert(priceData)
            .values(data)
            .returning({ id: priceData.id })

          if (!insertResult[0]?.['id']) {
            throw new Error('Failed to insert price data')
          }
        } else {
          await this.updatePriceData(existingEntry[0].id, data)
        }

        logger.info(
          `[PriceHistoryRepository] [addPriceDataToExistingPool]: Successfully added or updated price data for pool ${id}`,
        )
      })
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addPriceDataToExistingPool]: Error inserting/updating price data for pool ${id}, -> ${error}`,
      )
    }
  }

  //   // Retrieves a specific price record by timestamp
  //   public get = async (
  //     assetAddress: Address,
  //     timestamp: number,
  //   ): Promise<any | null> => {
  //     try {
  //       const model = this.getModel(assetAddress)
  //       return await model.findOne({ timestamp }) // Assuming Drizzle's `findOne` works similarly to Mongoose
  //     } catch (error) {
  //       logger.error(
  //         `[PriceHistoryRepository] [get] Error getting price history for : [${assetAddress}] - [${error}]`,
  //       )
  //       throw new Error(`Error getting price history for ${assetAddress}`)
  //     }
  //   }

  //   // Retrieves the latest price record for an asset
  //   public getLatest = async (assetAddress: Address): Promise<any | null> => {
  //     try {
  //       const model = this.getModel(assetAddress)
  //       // Assuming Drizzle's `findOne().sort().limit()` chain works similarly
  //       return await model.findOne().sort({ timestamp: -1 }).limit(1)
  //     } catch (error) {
  //       logger.error(
  //         `[PriceHistoryRepository] [getLatest] Error getting latest price history for : [${assetAddress}] - [${error}]`,
  //       )
  //       throw new Error(`Error getting latest price history for ${assetAddress}`)
  //     }
  //   }

  //   // Retrieves price records within a given timestamp range
  //   public getByRange = async (
  //     assetAddress: Address,
  //     startTimestamp: number,
  //     endTimestamp: number,
  //   ): Promise<any[]> => {
  //     try {
  //       const model = this.getModel(assetAddress)
  //       return await model.find({
  //         timestamp: {
  //           $gte: startTimestamp,
  //           $lte: endTimestamp,
  //         },
  //       }) // Similar query structure assuming Drizzle supports it
  //     } catch (error) {
  //       logger.error(
  //         `[PriceHistoryRepository] [getByRange] Error getting price history for : [${assetAddress}] - [${error}]`,
  //       )
  //       throw new Error(`Error getting price history for ${assetAddress}`)
  //     }
  //   }

  // Returns the current connection to the database (Drizzle instance)
  public getConnection = () => this.db
}
