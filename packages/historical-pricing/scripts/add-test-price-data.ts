import { logger } from '@oogabooga/core/logger'
import type { PriceDataEntry } from '@oogabooga/database/src/schema/historical-pricing-schema'
import appConfig from '../src/config/config'
import { PriceHistoryRepository } from '../src/repository/repository'

logger.init('auth-api', 'N/A', '', '')

const priceDataMultipleEntries: PriceDataEntry[] = [
  {
    address: '0x',
    block_number: '123457891080',
    price: 2001n,
    timestamp: new Date(),
    created_at: new Date(),
  },
  {
    address: '0xAddress5',
    block_number: '123457891090',
    price: 3001n,
    timestamp: new Date(),
    created_at: new Date(),
  },
]

async function insertBatch(databaseUrl: string) {
  try {
    const repo = new PriceHistoryRepository(databaseUrl)
    await repo.addTablesData(priceDataMultipleEntries)
    logger.info('[PriceRepository]: Batch insert successful')
  } catch (error) {
    logger.info('[PriceRepository]: Error during batch insert:', error)
  }
}

insertBatch(appConfig.pricingDbUrl)
