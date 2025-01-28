import { logger } from '@oogabooga/core/logger'
import { createHistoricalPricingDb, eq, inArray } from '@oogabooga/database'
import {
  assets,
  priceData,
} from '@oogabooga/database/src/schema/historical-pricing-schema'
import type { PriceDataEntry } from '@oogabooga/database/src/schema/historical-pricing-schema'
import type { Address } from 'viem'

export class PriceHistoryRepository {
  public readonly db: ReturnType<typeof createHistoricalPricingDb>
  constructor(dbUrl: string) {
    this.db = createHistoricalPricingDb(dbUrl)
  }

  public addTablesData = async (data: PriceDataEntry[]) => {
    try {
      if (data.length === 1) {
        await this.addSinglePriceData(data[0])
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
      await this.db.transaction(async (tx) => {
        const addressesToInsert = data
          .map((priceDataEntry) => priceDataEntry.address)
          .filter((address, index, self) => self.indexOf(address) === index)

        const existingAssets = await tx
          .select()
          .from(assets)
          .where(inArray(assets.address, addressesToInsert))

        const existingAddresses = new Set(
          existingAssets.map((asset) => asset.address),
        )

        const missingAddresses = addressesToInsert.filter(
          (address) => !existingAddresses.has(address),
        )

        if (missingAddresses.length > 0) {
          await tx
            .insert(assets)
            .values(missingAddresses.map((address) => ({ address })))
        }
        await tx.insert(priceData).values(data)

        logger.info(
          '[PriceHistoryRepository] [addMany]: Successfully added/updated price data.',
        )
      })
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addBatchPriceData]: Error during batch insert/update: ${error}`,
      )
      throw error
    }
  }

  private updatePriceData = async (id: number, data: PriceDataEntry) => {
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

  private addSinglePriceData = async (data: PriceDataEntry) => {
    try {
      await this.db.transaction(async (tx) => {
        const existingAsset = await tx
          .select()
          .from(assets)
          .where(eq(assets.address, data.address))
          .limit(1)

        if (existingAsset.length === 0) {
          await tx.insert(assets).values({ address: data.address })
        }
        const insertResult = await tx
          .insert(priceData)
          .values(data)
          .returning({ id: priceData.id })

        if (!insertResult[0]?.['id']) {
          throw new Error('Failed to insert price data')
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
    address: Address,
    data: PriceDataEntry,
  ) => {
    try {
      await this.db.transaction(async (tx) => {
        const existingAsset = await tx
          .select()
          .from(assets)
          .where(eq(assets.address, address))
          .limit(1)

        if (existingAsset.length === 0) {
          await tx.insert(assets).values({ address })
        }

        const existingPriceData = await tx
          .select()
          .from(priceData)
          .where(eq(priceData.address, address))
          .limit(1)

        if (existingPriceData.length === 0) {
          const insertResult = await tx
            .insert(priceData)
            .values(data)
            .returning({ id: priceData.id })

          if (!insertResult[0]?.['id']) {
            throw new Error('Failed to insert price data')
          }
        } else {
          await this.updatePriceData(existingPriceData[0].id, data)
        }

        logger.info(
          `[PriceHistoryRepository] [addPriceDataToExistingPool]: Successfully added or updated price data for pool ${address}`,
        )
      })
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addPriceDataToExistingPool]: Error inserting/updating price data for pool ${address}, -> ${error}`,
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
