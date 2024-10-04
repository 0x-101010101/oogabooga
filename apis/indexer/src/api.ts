import { Currency } from '@oogabooga/router'
import { Elysia } from '@oogabooga/utils'
import { STATS_CACHE_INTERVALS } from './config'
import {
  timeBasedAnalyticsQuerySchema,
  timeBasedVolumeAnalyticsQuerySchema,
  volumeAnalyticsSchema,
} from './schema'
import {
  getGeneralStats,
  getNewUsers,
  getReturningUsers,
  getTotalTransactions,
  getTotalUsers,
  getTotalVolumeByToken,
} from './service/analytics'
import { getAPY } from './service/apy'
import { getStats } from './service/stats'

export const index = new Elysia()

  .get('/stats', async ({ set }) => {
    set.headers['cache-control'] = `public, max-age=${STATS_CACHE_INTERVALS}`
    const stats = await getStats()

    return stats
  })
  .get('/apy', async ({ set }) => {
    set.headers['cache-control'] = `public, max-age=${STATS_CACHE_INTERVALS}`

    const apy = await getAPY()
    return { apy }
  })
  .group('/analytics', (app) =>
    app
      .group('/users', (appUser) =>
        appUser
          .get(
            '/returning',
            ({ query: { interval }, set }) => {
              set.headers['cache-control'] =
                's-maxage=900, stale-while-revalidate=86400'
              return getReturningUsers(interval)
            },
            { query: timeBasedAnalyticsQuerySchema },
          )
          .get(
            '/new',
            ({ query: { interval }, set }) => {
              set.headers['cache-control'] =
                's-maxage=900, stale-while-revalidate=86400'
              return getNewUsers(interval)
            },
            {
              query: timeBasedAnalyticsQuerySchema,
            },
          )
          .get(
            '/total',
            ({ query: { interval }, set }) => {
              set.headers['cache-control'] =
                's-maxage=900, stale-while-revalidate=86400'
              return getTotalUsers(interval)
            },
            {
              query: timeBasedAnalyticsQuerySchema,
            },
          ),
      )
      .get(
        '/tokens-volume',
        async ({
          query: { interval, currency = Currency.USD },
          error,
          set,
        }) => {
          set.headers['cache-control'] =
            's-maxage=900, stale-while-revalidate=86400'
          const volumesByToken = await getTotalVolumeByToken(interval, currency)

          if (volumesByToken === null) {
            return error(500, 'Analytics could not be calculated')
          }

          return volumesByToken
        },
        { query: timeBasedVolumeAnalyticsQuerySchema },
      )
      .get(
        '/transactions',
        ({ query: { interval }, set }) => {
          set.headers['cache-control'] =
            's-maxage=900, stale-while-revalidate=86400'
          return getTotalTransactions(interval)
        },
        { query: timeBasedAnalyticsQuerySchema },
      )
      .get(
        '/general',
        async ({ query: { currency = Currency.USD }, error, set }) => {
          set.headers['cache-control'] =
            's-maxage=900, stale-while-revalidate=86400'
          const generalStats = await getGeneralStats(currency)

          if (generalStats === null) {
            return error(500, 'Analytics could not be calculated')
          }

          return generalStats
        },
        {
          query: volumeAnalyticsSchema,
        },
      ),
  )
