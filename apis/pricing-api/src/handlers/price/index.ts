import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { createHistoricalPricingDb } from '@oogabooga/database'
import { PriceHistoryRepository } from '@oogabooga/historical-pricing/src/repository'
import {
  CHAIN_ID,
  PRICING_DATABASE_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from '../../config/config'
import {
  getByBlockSchema,
  getByRangeSchema,
  getLatestSchema,
} from '../../config/schema'
import { RequestStatistics } from '../../services/RequestStatistics'
import { priceProvider } from '../../services/services'

logger.init('pricing-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

const db = createHistoricalPricingDb(PRICING_DATABASE_URL)
const repo = new PriceHistoryRepository(db, CHAIN_ID)
const priceStatistics = new RequestStatistics('PricesV2', 60_000)

priceStatistics.start()

export const prices = new Elysia({ prefix: `/price/v2` })
  .decorate({
    repo,
    priceProvider,
  })
  .get(
    '/range',
    async ({ query: { assetAddress, startBlock, endBlock }, set }) => {
      set.headers['cache-control'] = 'public, max-age=60'
      priceStatistics.addAllRequest()

      const results = await repo.getByRange(assetAddress, startBlock, endBlock)
      return results
    },
    {
      query: getByRangeSchema,
    },
  )
  .get(
    '/block',
    async ({ query: { assetAddress, blockNumber }, set }) => {
      set.headers['cache-control'] = 'public, max-age=60'
      priceStatistics.addAllRequest()

      const results = await repo.get(assetAddress, blockNumber)
      return results
    },
    {
      query: getByBlockSchema,
    },
  )
  .get(
    '/latest',
    async ({ query: { assetAddress }, set }) => {
      set.headers['cache-control'] = 'public, max-age=60'
      priceStatistics.addAllRequest()

      const results = await repo.getLatest(assetAddress)
      return results
    },
    {
      query: getLatestSchema,
    },
  )
  .get('/assets', async (set) => {
    set.headers['cache-control'] = 'public, max-age=60'
    priceStatistics.addAllRequest()

    const results = await repo.getUniqueAssets()
    return results
  })
  .listen(3000, () => {
    logger.info('[Historical Price API]: running at http://localhost:3000')
  })
