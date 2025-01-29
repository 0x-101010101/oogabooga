import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PriceHistoryRepository } from '@oogabooga/historical-pricing/src/repository/repository'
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

const repo = new PriceHistoryRepository(PRICING_DATABASE_URL)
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

      if (!assetAddress || !startBlock || !endBlock) {
        return { error: 'Missing required query parameters' }
      }

      try {
        const results = await repo.getByRange(
          assetAddress,
          startBlock,
          endBlock,
        )
        return results
      } catch (error) {
        logger.error('[Historical Price API]: Error during getByRange:', error)
        return { error }
      }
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

      if (!assetAddress || !blockNumber) {
        return {
          error: '[Historical Price API]: Missing required query parameters',
        }
      }

      try {
        const results = await repo.get(assetAddress, blockNumber)
        return results
      } catch (error) {
        logger.error('[Historical Price API]: Error during getByBlock:', error)
        return { error }
      }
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

      if (!assetAddress) {
        return {
          error:
            '[Historical Price API]: Missing required query parameter: assetAddress',
        }
      }

      try {
        const results = await repo.getLatest(assetAddress)
        return results
      } catch (error) {
        logger.error('[Historical Price API]: Error during getLatest:', error)
        return { error }
      }
    },
    {
      query: getLatestSchema,
    },
  )
  .listen(3000, () => {
    logger.info('[Historical Price API]: running at http://localhost:3000')
  })
