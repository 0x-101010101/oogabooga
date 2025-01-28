import { logger } from '@oogabooga/core/logger'
import { createHistoricalPricingDb } from '@oogabooga/database'
import type { PriceDataEntry } from '@oogabooga/database/src/schema/historical-pricing-schema'
import { priceData } from '@oogabooga/database/src/schema/historical-pricing-schema'
import { zeroAddress } from 'viem'

const priceDataEntries: PriceDataEntry[] = [
  {
    address: `${zeroAddress}`,
    block_number: 123456,
    price: 2000n,
    timestamp: new Date(),
  },
]

async function insertBatch(databaseUrl: string) {
  try {
    const db = createHistoricalPricingDb(databaseUrl)
    await db.insert(priceData).values(priceDataEntries)
    logger.info('[PriceRepository]: Batch insert successful')
  } catch (error) {
    logger.error('[PriceRepository]: Error during batch insert:', error)
  }
}

insertBatch()
