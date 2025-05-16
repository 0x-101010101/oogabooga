import { Elysia, t, tAddress } from '@oogabooga/core/elysia'
import { CHAIN_ID, OB_TRADING_LEDGER_CONTRACT } from './config'
import { coreDb, ponderDb } from './db'
import {
  queryLeaderBoardSchema,
  timeBasedAnalyticsQuerySchema,
  transactionHistoryQuerySchema,
  volumeCronSchema,
} from './schema'
import { SwapAnalytics } from './service/analytics'
import { APYCalculator } from './service/apy'
import { getIntegrations } from './service/extractor'
import {
  OogaBucksAnalytics,
  TradingCompetitionAnalytics,
} from './service/ponder'
import { VolumeCronAnalytics } from './service/volume-cron'

export const index = new Elysia()
  .decorate({
    apyCalculator: new APYCalculator(coreDb),
  })
  .get('/apy', async ({ set, apyCalculator }) => {
    set.headers['cache-control'] = `no-cache`

    const apy = await apyCalculator.getAPY()
    return { apy }
  })
  .group('/analytics', (app) =>
    app
      .decorate({
        swapAnalytics: new SwapAnalytics(coreDb, ponderDb, CHAIN_ID),
      })
      .group('/users', (appUser) =>
        appUser
          .get(
            '/returning',
            ({ query: { interval }, set, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=300, stale-while-revalidate=86400'
              return swapAnalytics.getReturningUsers(interval)
            },
            { query: timeBasedAnalyticsQuerySchema },
          )
          .get(
            '/new',
            ({ query: { interval }, set, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=300, stale-while-revalidate=86400'
              return swapAnalytics.getNewUsers(interval)
            },
            {
              query: timeBasedAnalyticsQuerySchema,
            },
          )
          .get(
            '/total',
            ({ query: { interval }, set, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=300, stale-while-revalidate=86400'
              return swapAnalytics.getTotalUsers(interval)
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
            's-maxage=300, stale-while-revalidate=86400'
          const volumesByToken =
            await swapAnalytics.getTotalVolumeByToken(interval)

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
                's-maxage=300, stale-while-revalidate=86400'
              return swapAnalytics.getTransactionCount(interval)
            },
            {
              query: timeBasedAnalyticsQuerySchema,
            },
          )
          .get(
            '/history',
            ({
              set,
              query: { page, size, address, hash, token },
              swapAnalytics,
            }) => {
              set.headers['cache-control'] =
                's-maxage=3, stale-while-revalidate=60'
              return swapAnalytics.getTransactionHistory(
                page ?? 0,
                size ?? 10,
                hash,
                address,
                token,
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
        set.headers['cache-control'] = 's-maxage=15, stale-while-revalidate=120'
        const [generalStats, integrations] = await Promise.all([
          swapAnalytics.getLandingPageStats(),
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
        set.headers['cache-control'] = 's-maxage=15, stale-while-revalidate=120'
        const generalStats = await swapAnalytics.getGeneralStats()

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
        swapAnalytics: new SwapAnalytics(coreDb, ponderDb, CHAIN_ID),
      })
      .get('/slippage', async ({ swapAnalytics }) => ({
        totalPositiveSlippage:
          await swapAnalytics.getTotalPositiveSlippageOfKnownTokens(),
        totalVolume: await swapAnalytics.getTotalVolumeOfKnownTokens(),
      })),
  )
  .group('/volume', (app) =>
    app
      .decorate({
        volumeAnalytics: new VolumeCronAnalytics(ponderDb, CHAIN_ID),
      })
      .get(
        '/user-volume',
        async ({ set, query, error, volumeAnalytics }) => {
          set.headers['cache-control'] = 's-maxage=3, stale-while-revalidate=3'

          const startTime = new Date(query.start).getTime()
          const endTime = new Date(query.end).getTime()

          if (endTime <= startTime) {
            return error(
              400,
              '[Volume Analytics Error]: start date must be greater than end date',
            )
          }
          const [volumesError, volumesResult] =
            await volumeAnalytics.getAssetVolume(startTime, endTime, 'hour')

          if (volumesError) {
            return error(
              400,
              `[Volume Analytics Error]: ${volumesError.message} ${startTime}`,
            )
          }

          return volumesResult
        },
        {
          query: volumeCronSchema,
        },
      ),
  )
