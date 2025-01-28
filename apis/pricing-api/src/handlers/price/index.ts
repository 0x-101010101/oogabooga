import { Elysia, t, tAddress } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PriceHistoryRepository } from '@oogabooga/historical-pricing/src/repository/repository'
import {
  CHAIN_ID,
  PRICING_DATABASE_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from '../../config/config'
import { RequestStatistics } from '../../services/RequestStatistics'
import { priceProvider } from '../../services/services'

logger.init('pricing-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

const repo = new PriceHistoryRepository(PRICING_DATABASE_URL)
const priceStatistics = new RequestStatistics('Prices', 60_000) // update log once per min
priceStatistics.start()

export const prices = new Elysia({ prefix: `/price/v1` })
  .decorate({
    repo,
    priceProvider,
  })
  .get(
    '/range',
    async ({ query: { assetAddress, startBlock, endBlock }, set }) => {
      set.headers['cache-control'] = 'public, max-age=60' // Adjust cache headers as needed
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
        logger.error('[PriceRepository]: Error during getByRange:', error)
        return { error: 'Error fetching price by range' }
      }
    },
    {
      query: t.Object({
        assetAddress: tAddress(),
        startBlock: t.String(),
        endBlock: t.String(),
      }),
    },
  )
  .get(
    '/block',
    async ({ query: { assetAddress, blockNumber }, set }) => {
      set.headers['cache-control'] = 'public, max-age=60'
      priceStatistics.addAllRequest()

      if (!assetAddress || !blockNumber) {
        return { error: 'Missing required query parameters' }
      }

      try {
        const results = await repo.get(assetAddress, blockNumber)
        return results
      } catch (error) {
        logger.error('[PriceRepository]: Error during getByBlock:', error)
        return { error: 'Error fetching price by block' }
      }
    },
    {
      query: t.Object({
        assetAddress: tAddress(),
        blockNumber: t.String(),
      }),
    },
  )
  .get(
    '/latest',
    async ({ query: { assetAddress }, set }) => {
      set.headers['cache-control'] = 'public, max-age=60' // Adjust cache headers as needed
      priceStatistics.addAllRequest()

      if (!assetAddress) {
        return { error: 'Missing required query parameter: assetAddress' }
      }

      try {
        const results = await repo.getLatest(assetAddress)
        return results
      } catch (error) {
        logger.error('[PriceRepository]: Error during getLatest:', error)
        return { error: 'Error fetching latest price' }
      }
    },
    {
      query: t.Object({
        assetAddress: tAddress(),
      }),
    },
  )
  .listen(3000, () => {
    logger.info('Price API is running at http://localhost:3000')
  })
