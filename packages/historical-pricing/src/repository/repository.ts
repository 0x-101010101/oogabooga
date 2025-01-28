import { logger } from '@oogabooga/core/logger'
import { createHistoricalPricingDb, eq, inArray } from '@oogabooga/database'
import {
  assets,
  priceData,
} from '@oogabooga/database/src/schema/historical-pricing-schema'
import type { PriceDataEntry } from '@oogabooga/database/src/schema/historical-pricing-schema'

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
          .map((priceDataEntry) => ({
            address: priceDataEntry.address,
            block_number: priceDataEntry.block_number,
          }))
          .filter(
            (value, index, self) =>
              self.findIndex(
                (v) =>
                  v.address === value.address &&
                  v.block_number === value.block_number,
              ) === index,
          )

        const existingEntries = await tx
          .select()
          .from(priceData)
          .where(
            inArray(
              priceData.address,
              addressesToInsert.map((entry) => entry.address),
            ) &&
              inArray(
                priceData.block_number,
                addressesToInsert.map((entry) => entry.block_number),
              ),
          )
          .catch((error) => {
            logger.error(
              `[PriceHistoryRepository] [addBatchPriceData]: Transaction failed, tx rolled back: => ${error}`,
            )
          })

        const existingPairs = new Set(
          existingEntries.map(
            (entry) => `${entry.address}_${entry.block_number}`,
          ),
        )
        const filteredData = data.filter(
          (entry) =>
            !existingPairs.has(`${entry.address}_${entry.block_number}`),
        )

        const addressesToInsert1 = filteredData
          .map((priceDataEntry) => priceDataEntry.address)
          .filter((address, index, self) => self.indexOf(address) === index)

        const existingAssets = await tx
          .select()
          .from(assets)
          .where(inArray(assets.address, addressesToInsert1))
          .catch((error) => {
            logger.error(
              `[PriceHistoryRepository] [addBatchPriceData]: Transaction failed, tx rolled back: => ${error}`,
            )
          })

        const existingAddresses = new Set(
          existingAssets.map((asset) => asset.address),
        )

        const missingAddresses = addressesToInsert1.filter(
          (address) => !existingAddresses.has(address),
        )

        if (missingAddresses.length > 0) {
          await tx
            .insert(assets)
            .values(missingAddresses.map((address) => ({ address })))
        }
        if (filteredData.length > 0) {
          await tx.insert(priceData).values(filteredData)
        }

        logger.info(
          '[PriceHistoryRepository] [addBatchPriceData]: Successfully added/updated price data.',
        )
      })
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addBatchPriceData]: Error during batch insert/update: ${error}`,
      )
      throw error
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
