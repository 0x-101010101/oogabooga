import { Elysia, t, tAddress } from '@oogabooga/core/elysia'
import {
  GENERAL_STATS_KEY,
  LANDING_PAGE_STATS_KEY,
  TOKEN_VOLUME_STATS_KEY,
  USERS_NEW_KEY,
  USERS_RETURNING_KEY,
  USERS_TOTAL_KEY,
  cacheService,
} from './cache'
import {
  CHAIN_ID,
  OB_TRADING_LEDGER_CONTRACT,
  STATS_CACHE_INTERVALS,
} from './config'
import { ponderDb } from './db'
import {
  queryLeaderBoardSchema,
  timeBasedAnalyticsQuerySchema,
  transactionHistoryQuerySchema,
} from './schema'
import { SwapAnalytics } from './service/analytics'
import { getAPY } from './service/apy'
import { getIntegrations } from './service/extractor'
import {
  OogaBucksAnalytics,
  TradingCompetitionAnalytics,
} from './service/ponder'

export const index = new Elysia()
  .get('/apy', async ({ set }) => {
    set.headers['cache-control'] = `public, max-age=${STATS_CACHE_INTERVALS}`

    const apy = await getAPY()
    return { apy }
  })
  .group('/analytics', (app) =>
    app
      .decorate({
        swapAnalytics: new SwapAnalytics(ponderDb, CHAIN_ID),
      })
      .group('/users', (appUser) =>
        appUser
          .get(
            '/returning',
            ({ query: { interval }, set, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=900, stale-while-revalidate=86400'
              return cacheService.get(
                { baseKey: USERS_RETURNING_KEY, params: { interval } },
                () => swapAnalytics.getReturningUsers(interval),
              )
            },
            { query: timeBasedAnalyticsQuerySchema },
          )
          .get(
            '/new',
            ({ query: { interval }, set, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=900, stale-while-revalidate=86400'
              return cacheService.get(
                { baseKey: USERS_NEW_KEY, params: { interval } },
                () => swapAnalytics.getNewUsers(interval),
              )
            },
            {
              query: timeBasedAnalyticsQuerySchema,
            },
          )
          .get(
            '/total',
            ({ query: { interval }, set, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=900, stale-while-revalidate=86400'
              return cacheService.get(
                { baseKey: USERS_TOTAL_KEY, params: { interval } },
                () => swapAnalytics.getTotalUsers(interval),
              )
            },
            {
              query: timeBasedAnalyticsQuerySchema,
            },
          ),
      )
      .get(
        '/tokens-volume',
        async ({ query: { interval }, error, set, swapAnalytics }) => {
          set.headers['cache-control'] =
            's-maxage=900, stale-while-revalidate=86400'
          const volumesByToken = await cacheService.get(
            { baseKey: TOKEN_VOLUME_STATS_KEY, params: { interval } },
            () => swapAnalytics.getTotalVolumeByToken(interval),
          )

          if (volumesByToken === null) {
            return error(500, 'Analytics could not be calculated')
          }

          return volumesByToken
        },
        { query: timeBasedAnalyticsQuerySchema },
      )
      .group('/transactions', (appTx) =>
        appTx
          .get(
            '',
            ({ query: { interval }, set, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=900, stale-while-revalidate=86400'
              return swapAnalytics.getTransactionCount(interval)
            },
            {
              query: timeBasedAnalyticsQuerySchema,
            },
          )
          .get(
            '/history',
            ({ set, query: { page, size, address, hash }, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=3, stale-while-revalidate=60'
              return swapAnalytics.getTransactionHistory(
                page ?? 0,
                size ?? 10,
                hash,
                address,
              )
            },
            {
              query: transactionHistoryQuerySchema,
            },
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
      .get('/general/landing-page', async ({ error, set, swapAnalytics }) => {
        set.headers['cache-control'] =
          's-maxage=900, stale-while-revalidate=86400'
        const [generalStats, integrations] = await Promise.all([
          cacheService.get({ baseKey: LANDING_PAGE_STATS_KEY }, () =>
            swapAnalytics.getLandingPageStats(),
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
      })
      .get('/general', async ({ error, set, swapAnalytics }) => {
        set.headers['cache-control'] =
          's-maxage=900, stale-while-revalidate=86400'
        const generalStats = await cacheService.get(
          { baseKey: GENERAL_STATS_KEY },
          () => swapAnalytics.getGeneralStats(),
        )

        if (generalStats === null) {
          return error(500, 'Analytics could not be calculated')
        }

        return generalStats
      })
      .group('/trading', { tags: ['Trading-Competition'] }, (app) =>
        app
          .decorate({
            tradingCompetition: new TradingCompetitionAnalytics(
              ponderDb,
              OB_TRADING_LEDGER_CONTRACT,
            ),
          })
          .get(
            '/user',
            async ({ tradingCompetition, query: { address }, error, set }) => {
              set.headers['cache-control'] =
                's-maxage=3, stale-while-revalidate=3'
              const res = await tradingCompetition.getUserStats(address)
              if (!res) {
                return error(422, 'User not found')
              }
              return res
            },
            {
              query: t.Object({
                address: tAddress(),
              }),
            },
          )
          .get(
            '/leaderboard',
            async ({
              tradingCompetition,
              set,
              query: { page, size, user },
            }) => {
              set.headers['cache-control'] =
                's-maxage=3, stale-while-revalidate=3'
              return tradingCompetition.getLeaderboard(user, page, size)
            },
            {
              query: queryLeaderBoardSchema,
            },
          )
          .get('/stats', async ({ tradingCompetition, set }) => {
            set.headers['cache-control'] =
              's-maxage=3, stale-while-revalidate=3'
            return tradingCompetition.getStats()
          }),
      ),
  )
  .group('/admin', (app) =>
    app
      .decorate({
        swapAnalytics: new SwapAnalytics(ponderDb, CHAIN_ID),
      })
      .get('/slippage', async ({ swapAnalytics }) => ({
        totalPositiveSlippage:
          await swapAnalytics.getTotalPositiveSlippageOfKnownTokens(),
        totalVolume: await swapAnalytics.getTotalVolumeOfKnownTokens(),
      })),
  )
