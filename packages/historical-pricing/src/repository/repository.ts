import { logger } from '@oogabooga/core/logger'
import {
  createHistoricalPricingDb,
  desc,
  eq,
  inArray,
  lt,
  //   asc
} from '@oogabooga/database'
import {
  assets,
  priceData,
} from '@oogabooga/database/src/schema/historical-pricing-schema'
import type { PriceDataEntry } from '@oogabooga/database/src/schema/historical-pricing-schema'
import type { ChainId } from 'sushi'
import type { Address } from 'viem'

export class PriceHistoryRepository {
  public readonly chainId: string
  public readonly db: ReturnType<typeof createHistoricalPricingDb>

  constructor(dbUrl: string, chainId: ChainId) {
    this.chainId = chainId.toString()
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
            throw new Error(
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
            throw new Error(
              `[PriceHistoryRepository] [addBatchPriceData]: Transaction selection failed, tx rolled back: => ${error}`,
            )
          })

        const existingAddresses = new Set(
          existingAssets.map((asset) => asset.address),
        )

        const missingAddresses = addressesToInsert1.filter(
          (address) => !existingAddresses.has(address),
        )

        if (missingAddresses.length > 0) {
          await tx.insert(assets).values(
            missingAddresses.map((address) => ({
              address,
              chain_id: this.chainId,
            })),
          )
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
          await tx
            .insert(assets)
            .values({ address: data.address, chain_id: this.chainId })
        }
        const insertResult = await tx
          .insert(priceData)
          .values(data)
          .returning({ id: priceData.id })

        if (!insertResult[0]?.['id']) {
          throw new Error(
            '[PriceHistoryRepository] [addPoolSinglePriceData]: Failed to insert price data',
          )
        }
        logger.info(
          '[PriceHistoryRepository] [addPoolSinglePriceData]: Successfully added or updated price data.',
        )
      })
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [addPoolSinglePriceData]: => ${error}`,
      )
    }
  }

  public get = async (
    assetAddress: Address,
    blockNumber: string,
  ): Promise<any | null> => {
    try {
      const exactPrice = await this.db
        .select()
        .from(priceData)
        .where(
          eq(priceData.address, assetAddress) &&
            eq(priceData.block_number, blockNumber),
        )
        .limit(1)
        .catch((error) => {
          throw new Error(
            `[PriceHistoryRepository] [get]: Transaction selection failed, tx rolled back: => ${error}`,
          )
        })

      if (exactPrice.length > 0) {
        return exactPrice[0]
      }

      const closestPrice = await this.db
        .select()
        .from(priceData)
        .where(
          eq(priceData.address, assetAddress) &&
            lt(priceData.block_number, blockNumber),
        )
        .orderBy(priceData.block_number)
        .limit(1)
        .catch((error) => {
          throw new Error(
            `[PriceHistoryRepository] [get]: Transaction selection failed, tx rolled back: => ${error}`,
          )
        })

      return closestPrice.length > 0 ? closestPrice[0] : null
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [get]: Error retrieving price for ${assetAddress} at block ${blockNumber}: ${error}`,
      )
      return null
    }
  }

  public getLatest = async (assetAddress: Address): Promise<any | null> => {
    try {
      const latestPrice = await this.db
        .select()
        .from(priceData)
        .where(eq(priceData.address, assetAddress))
        .orderBy(desc(priceData.block_number))
        .limit(1)
        .catch((error) => {
          throw new Error(
            `[PriceHistoryRepository] [getLatest]: Transaction selection failed, tx rolled back: => ${error}`,
          )
        })

      return latestPrice.length > 0 ? latestPrice[0] : null
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [getLatest]: Error retrieving latest price for ${assetAddress}: ${error}`,
      )
      return null
    }
  }

  public getByRange = async (
    assetAddress: Address,
    startBlock: string,
    endBlock: string,
  ): Promise<any[]> => {
    try {
      const allPriceEntries = await this.db
        .select()
        .from(priceData)
        .where(eq(priceData.address, assetAddress))
        .catch((error) => {
          throw new Error(
            `[PriceHistoryRepository] [getByRange]: Error retrieving all price entries for ${assetAddress}: ${error}`,
          )
        })

      const filteredPriceEntries = allPriceEntries.filter(
        (entry) =>
          Number.parseInt(entry.block_number, 10) >=
            Number.parseInt(startBlock, 10) &&
          Number.parseInt(entry.block_number, 10) <=
            Number.parseInt(endBlock, 10),
      )

      filteredPriceEntries.sort(
        (a, b) =>
          Number.parseInt(a.block_number, 10) -
          Number.parseInt(b.block_number, 10),
      )

      return filteredPriceEntries
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [getByRange]: Error retrieving price range for ${assetAddress}: ${error}`,
      )
      return []
    }
  }

  public getUniqueAssets = async (): Promise<Address[]> => {
    try {
      const uniqueAssets = await this.db
        .select()
        .from(assets)
        .catch((error) => {
          throw new Error(
            `[PriceHistoryRepository] [getUniqueAssets]: Error retrieving unique asset addresses: => ${error}`,
          )
        })

      return uniqueAssets.map((asset) => asset.address)
    } catch (error) {
      logger.error(
        `[PriceHistoryRepository] [getUniqueAssets]: Error retrieving unique assets: ${error}`,
      )
      return []
    }
  }
  // Returns the current connection to the database (Drizzle instance)
  public getConnection = () => this.db
}
