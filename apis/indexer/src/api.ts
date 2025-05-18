import { Elysia } from '@oogabooga/core/elysia'
import { CHAIN_ID } from './config'
import { coreDb, ponderDb } from './db'
import {
  timeBasedAnalyticsQuerySchema,
  transactionHistoryQuerySchema,
  volumeCronSchema,
} from './schema'
import { SwapAnalytics } from './service/analytics'
import { APYCalculator } from './service/apy'
import { getIntegrations } from './service/extractor'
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
