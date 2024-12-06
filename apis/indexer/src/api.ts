import { Elysia } from '@oogabooga/core/elysia'
import { Currency } from '@oogabooga/router'
import {
  GENERAL_STATS_KEY,
  LANDING_PAGE_STATS_KEY,
  TOKEN_VOLUME_STATS_KEY,
  USERS_NEW_KEY,
  USERS_RETURNING_KEY,
  USERS_TOTAL_KEY,
  cacheService,
} from './cache'
import { STATS_CACHE_INTERVALS } from './config'
import { ponderDb } from './db'
import {
  timeBasedAnalyticsQuerySchema,
  timeBasedVolumeAnalyticsQuerySchema,
  transactionHistoryQuerySchema,
  volumeAnalyticsSchema,
} from './schema'
import {
  getGeneralStats,
  getLandingPageStats,
  getNewUsers,
  getReturningUsers,
  getTotalPositiveSlippageOfKnownTokens,
  getTotalTransactions,
  getTotalUsers,
  getTotalVolumeByToken,
  getTotalVolumeOfKnownTokens,
  getTransactionHistory,
} from './service/analytics'
import { getAPY } from './service/apy'
import { getIntegrations } from './service/extractor'
import { OogaBucksAnalytics } from './service/ponder'

export const index = new Elysia()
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
              return cacheService.get(
                { baseKey: USERS_RETURNING_KEY, params: { interval } },
                () => getReturningUsers(interval),
              )
            },
            { query: timeBasedAnalyticsQuerySchema },
          )
          .get(
            '/new',
            ({ query: { interval }, set }) => {
              set.headers['cache-control'] =
                's-maxage=900, stale-while-revalidate=86400'
              return cacheService.get(
                { baseKey: USERS_NEW_KEY, params: { interval } },
                () => getNewUsers(interval),
              )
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
              return cacheService.get(
                { baseKey: USERS_TOTAL_KEY, params: { interval } },
                () => getTotalUsers(interval),
              )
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
          const volumesByToken = await cacheService.get(
            { baseKey: TOKEN_VOLUME_STATS_KEY, params: { interval, currency } },
            () => getTotalVolumeByToken(interval, currency),
          )

          if (volumesByToken === null) {
            return error(500, 'Analytics could not be calculated')
          }

          return volumesByToken
        },
        { query: timeBasedVolumeAnalyticsQuerySchema },
      )
      .group('/transactions', (appTx) =>
        appTx
          .get(
            '',
            ({ query: { interval }, set }) => {
              set.headers['cache-control'] =
                's-maxage=900, stale-while-revalidate=86400'
              return getTotalTransactions(interval)
            },
            { query: timeBasedAnalyticsQuerySchema },
          )
          .get(
            '/history',
            ({ set, query: { page, size, address, hash } }) => {
              set.headers['cache-control'] =
                's-maxage=3, stale-while-revalidate=60'

              return getTransactionHistory(page ?? 0, size ?? 10, hash, address)
            },
            { query: transactionHistoryQuerySchema },
          ),
      )
      .group(
        '/oogabucks',
        {
          tags: ['OogaBucks'],
        },
        (app) =>
          app
            .decorate({
              OogaBucksAnalyticsService: new OogaBucksAnalytics(ponderDb),
            })
            .get('/holders', async ({ OogaBucksAnalyticsService }) =>
              OogaBucksAnalyticsService.getHolderAddresses(),
            )
            .get(
              '/holders/cumulative',
              async ({ OogaBucksAnalyticsService, query: { interval } }) =>
                OogaBucksAnalyticsService.getHoldersCumulative(interval),
              { query: timeBasedAnalyticsQuerySchema },
            )
            .get('/convert/txn', async ({ OogaBucksAnalyticsService }) =>
              OogaBucksAnalyticsService.getConvertTransactions(),
            )
            .get(
              '/convert/volume',
              async ({ OogaBucksAnalyticsService, query: { interval } }) =>
                OogaBucksAnalyticsService.getConvertVolume(interval),
              {
                query: timeBasedAnalyticsQuerySchema,
              },
            )
            .get('/claim/txn', async ({ OogaBucksAnalyticsService }) =>
              OogaBucksAnalyticsService.getClaimTransactions(),
            )
            .get(
              '/claim/volume',
              async ({ OogaBucksAnalyticsService, query: { interval } }) =>
                OogaBucksAnalyticsService.getClaimVolume(interval),
              {
                query: timeBasedAnalyticsQuerySchema,
              },
            )
            .get('/general', async ({ OogaBucksAnalyticsService }) => ({
              holdingRate: await OogaBucksAnalyticsService.getHoldingStats(),
            })),
      )
      .get(
        '/general/landing-page',
        async ({ query: { currency = Currency.USD }, error, set }) => {
          set.headers['cache-control'] =
            's-maxage=900, stale-while-revalidate=86400'
          const [generalStats, integrations] = await Promise.all([
            cacheService.get({ baseKey: LANDING_PAGE_STATS_KEY }, () =>
              getLandingPageStats(currency),
            ),
            getIntegrations(),
          ])

          if (generalStats === null) {
            return error(500, 'Analytics could not be calculated')
          }

          return {
            ...generalStats,
            integrations,
          }
        },
        {
          query: volumeAnalyticsSchema,
        },
      )
      .get(
        '/general',
        async ({ query: { currency = Currency.USD }, error, set }) => {
          set.headers['cache-control'] =
            's-maxage=900, stale-while-revalidate=86400'
          const [generalStats, integrations] = await Promise.all([
            cacheService.get({ baseKey: GENERAL_STATS_KEY }, () =>
              getGeneralStats(currency),
            ),
            getIntegrations(),
          ])

          if (generalStats === null) {
            return error(500, 'Analytics could not be calculated')
          }

          return {
            ...generalStats,
            integrations,
          }
        },
        {
          query: volumeAnalyticsSchema,
        },
      ),
  )
  .group('/admin', (app) =>
    app.get('/slippage', async () => ({
      totalPositiveSlippage: await getTotalPositiveSlippageOfKnownTokens(),
      totalVolume: await getTotalVolumeOfKnownTokens(),
    })),
  )
