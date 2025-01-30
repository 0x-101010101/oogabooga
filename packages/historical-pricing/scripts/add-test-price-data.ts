import { logger } from '@oogabooga/core/logger'
import { createHistoricalPricingDb } from '@oogabooga/database'
import { ChainId } from 'sushi'
import { PriceHistoryRepository } from '../src/repository'
import type { PriceDataEntry } from '../src/types'

logger.init('historical-pricing', 'N/A', 'N/A', 'N/A')

const PRICING_DB_URL = '' // add to test

const priceDataMultipleEntries: PriceDataEntry[] = [
  {
    address: '0x7507c1dc16935b82698e4c63f2746a2fcf994df8',
    block_number: '98698091',
    price: '1.000000000000',
    chain_id: ChainId.BERACHAIN_BARTIO.toString(),
    timestamp: new Date('2025-01-28T13:25:34.226Z'),
    created_at: new Date('2025-01-28T13:25:34.226Z'),
  },
]

async function insertBatch(databaseUrl: string) {
  try {
    const repo = new PriceHistoryRepository(
      createHistoricalPricingDb(databaseUrl),
      ChainId.BERACHAIN_BARTIO,
    )
    await repo.addTablesData(priceDataMultipleEntries)
    logger.info('[PriceRepository]: Batch insert successful')
  } catch (error) {
    logger.info('[PriceRepository]: Error during batch insert:', error)
  }
}

insertBatch(PRICING_DB_URL)
