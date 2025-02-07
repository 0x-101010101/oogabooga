import { logger } from '@oogabooga/core/logger'
import {
  type CoreDb,
  type PriceDataEntry,
  coreSchema,
  desc,
  eq,
  lt,
} from '@oogabooga/database'
import type { ChainId } from 'sushi'
import type { Address } from 'viem'

export class PriceHistoryRepository {
  public readonly chainId: string
  public readonly db: CoreDb

  constructor(db: CoreDb, chainId: ChainId) {
    this.chainId = chainId.toString()
    this.db = db
  }

  public addTablesData = async (data: PriceDataEntry[]) => {
    try {
      await this.db.transaction(async (tx) => {
        if (data.length > 0) {
          await tx
            .insert(coreSchema.assets)
            .values(
              data.map((dataEntry) => ({
                address: dataEntry.address,
                chain_id: this.chainId,
              })),
            )
            .onConflictDoNothing({ target: coreSchema.assets.address })

          const addDataRes = await tx
            .insert(coreSchema.priceData)
            .values(data)
            .onConflictDoNothing()
            .returning({ ids: coreSchema.priceData.address })

          if (addDataRes.length === 0) {
            logger.info('[addBatchPriceData]: No entries added!')
            return
          }
          logger.info(
            `[addBatchPriceData]: Success! Updated ${addDataRes.length} entries`,
          )
        }
      })
    } catch (error) {
      logger.error(`[PriceHistoryRepository] [addBatchPriceData]: ${error}`)
    }
  }

  public get = async (assetAddress: Address, blockNumber: string) => {
    try {
      const exactPrice = await this.db
        .select()
        .from(coreSchema.priceData)
        .where(
          eq(coreSchema.priceData.address, assetAddress) &&
            eq(coreSchema.priceData.block_number, blockNumber),
        )
        .limit(1)

      if (exactPrice.length > 0) {
        return exactPrice[0]
      }

      const closestPrice = await this.db
        .select()
        .from(coreSchema.priceData)
        .where(
          eq(coreSchema.priceData.address, assetAddress) &&
            lt(coreSchema.priceData.block_number, blockNumber),
        )
        .orderBy(coreSchema.priceData.block_number)
        .limit(1)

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
        .from(coreSchema.priceData)
        .where(eq(coreSchema.priceData.address, assetAddress))
        .orderBy(desc(coreSchema.priceData.block_number))
        .limit(1)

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
        .from(coreSchema.priceData)
        .where(eq(coreSchema.priceData.address, assetAddress))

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
      const uniqueAssets = await this.db.select().from(coreSchema.assets)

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
