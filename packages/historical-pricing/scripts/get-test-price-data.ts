import { logger } from '@oogabooga/core/logger'
import appConfig from '../src/config/config'
import { PriceHistoryRepository } from '../src/repository/repository'

logger.init('auth-api', 'N/A', '', '')

async function insertBatch(databaseUrl: string) {
  try {
    const repo = new PriceHistoryRepository(databaseUrl)
    const results = await repo.getByRange(
      '0x2577d24a26f8fa19c1058a8b0106e2c7303454a4',
      '9876326',
      '9876329',
    )
    logger.info('[PriceRepository]: Batch insert successful')
    return results
  } catch (error) {
    logger.info('[PriceRepository]: Error during batch insert:', error)
  }
}

insertBatch(appConfig.pricingDbUrl).then((r) => console.log(r))
