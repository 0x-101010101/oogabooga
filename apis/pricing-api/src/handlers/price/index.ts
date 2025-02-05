import { Elysia } from '@oogabooga/core/elysia'
import { priceProvider, priceStatistics, repo } from '../../services/services'
import { getByBlockSchema, getByRangeSchema, getLatestSchema } from './schema'

export const prices = new Elysia({ prefix: `/price/v2` })
  .decorate({
    repo,
    priceProvider,
    priceStatistics,
  })
  .get(
    '/range',
    async ({
      query: { assetAddress, startBlock, endBlock },
      set,
      priceStatistics,
      repo,
    }) => {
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
    async ({
      query: { assetAddress, blockNumber },
      set,
      priceStatistics,
      repo,
    }) => {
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
    async ({ query: { assetAddress }, set, priceStatistics, repo }) => {
      set.headers['cache-control'] = 'public, max-age=60'
      priceStatistics.addAllRequest()

      const results = await repo.getLatest(assetAddress)
      return results
    },
    {
      query: getLatestSchema,
    },
  )
  .get('/assets', async ({ set, priceStatistics, repo }) => {
    set.headers['cache-control'] = 'public, max-age=60'
    priceStatistics.addAllRequest()

    const results = await repo.getUniqueAssets()
    return results
  })
