import { logger } from '@oogabooga/core/logger'
import { ChainId } from 'sushi'
import appConfig from '../src/config/config'
import { PriceHistoryRepository } from '../src/repository/repository'

logger.init('historical-pricing', 'N/A', 'N/A', 'N/A')

async function getByRange(databaseUrl: string) {
  try {
    const repo = new PriceHistoryRepository(
      databaseUrl,
      ChainId.BERACHAIN_BARTIO,
    )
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

async function getByBlock(databaseUrl: string) {
  try {
    const repo = new PriceHistoryRepository(
      databaseUrl,
      ChainId.BERACHAIN_BARTIO,
    )
    const results = await repo.get(
      '0x2577d24a26f8fa19c1058a8b0106e2c7303454a4',
      '9876326',
    )
    logger.info('[PriceRepository]: Batch insert successful')
    return results
  } catch (error) {
    logger.info('[PriceRepository]: Error during batch insert:', error)
  }
}

async function getLatest(databaseUrl: string) {
  try {
    const repo = new PriceHistoryRepository(
      databaseUrl,
      ChainId.BERACHAIN_BARTIO,
    )
    const results = await repo.getLatest(
      '0x2577d24a26f8fa19c1058a8b0106e2c7303454a4',
    )
    logger.info('[PriceRepository]: Batch insert successful')
    return results
  } catch (error) {
    logger.info('[PriceRepository]: Error during batch insert:', error)
  }
}

getLatest(appConfig.pricingDbUrl).then((r) => console.log(r))
getByBlock(appConfig.pricingDbUrl).then((r) => console.log(r))
getByRange(appConfig.pricingDbUrl).then((r) => console.log(r))
