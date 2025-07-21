import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { ANALYTICS_SUPPORTED_CHAIN_IDS } from './config'
import { coreDb, ponderDb } from './db'
import {
  analyticsChainIdQuery,
  timeBasedAnalyticsQuerySchema,
  transactionHistoryQuerySchema,
} from './schema'
import { SwapAnalytics } from './service/analytics'
import { APYCalculator } from './service/apy'
import { getIntegrations } from './service/extractor'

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
        swapAnalytics: new SwapAnalytics(coreDb, ponderDb),
      })
      .group('/users', (appUser) =>
        appUser
          .get(
            '/returning',
            async ({ query, status, set, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=300, stale-while-revalidate=86400'

              const [error, users] = await swapAnalytics.getReturningUsers(
                query.interval,
                query.chainId,
              )

              if (error) {
                logger.error('[Analytics API]: Failed to fetch users', error)
                return status(500, 'Failed to fetch users')
              }
              return users
            },
            { query: timeBasedAnalyticsQuerySchema },
          )
          .get(
            '/new',
            async ({ query, status, set, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=300, stale-while-revalidate=86400'

              const [error, users] = await swapAnalytics.getNewUsers(
                query.interval,
                query.chainId,
              )

              if (error) {
                logger.error(
                  '[Analytics API]: Failed to fetch new users',
                  error,
                )
                return status(500, 'Failed to fetch new users')
              }
              return users
            },
            {
              query: timeBasedAnalyticsQuerySchema,
            },
          )
          .get(
            '/total',
            async ({ query, status, set, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=300, stale-while-revalidate=86400'

              const [error, users] = await swapAnalytics.getTotalUsers(
                query.interval,
                query.chainId,
              )

              if (error) {
                logger.error(
                  '[Analytics API]: Failed to fetch new users',
                  error,
                )
                return status(500, 'Failed to fetch new users')
              }
              return users
            },
            {
              query: timeBasedAnalyticsQuerySchema,
            },
          ),
      )
      .get(
        '/tokens-volume',
        async ({
          query: { interval, chainId },
          status,
          set,
          swapAnalytics,
        }) => {
          set.headers['cache-control'] =
            's-maxage=300, stale-while-revalidate=86400'
          const volumesByToken = await swapAnalytics.getTotalVolumeByToken(
            interval,
            chainId,
          )

          if (volumesByToken === null) {
            return status(500, 'Analytics could not be calculated')
          }

          return volumesByToken
        },
        { query: timeBasedAnalyticsQuerySchema },
      )
      .group('/transactions', (appTx) =>
        appTx
          .get(
            '',
            async ({ query, set, status, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=300, stale-while-revalidate=86400'

              const [error, txns] = await swapAnalytics.getTransactionCount(
                query.interval,
                query.chainId,
              )

              if (error) {
                logger.error(
                  '[Analytics API]: Failed to fetch transactions',
                  error,
                )
                return status(500, 'Failed to fetch transactions')
              }
              return txns
            },
            {
              query: timeBasedAnalyticsQuerySchema,
            },
          )
          .get(
            '/history',
            async ({ set, query, status, swapAnalytics }) => {
              set.headers['cache-control'] =
                's-maxage=3, stale-while-revalidate=60'

              const [error, history] =
                await swapAnalytics.getTransactionHistory(
                  query.page ?? 0,
                  query.size ?? 10,
                  query.hash,
                  query.address,
                  query.token,
                  query.chainId,
                )
              if (error) {
                logger.error('[Analytics API]: Failed to fetch history', error)
                return status(500, 'Failed to fetch history')
              }
              return history
            },
            {
              query: transactionHistoryQuerySchema,
            },
          ),
      )
      .get(
        '/general/landing-page',
        async ({ status, query, set, swapAnalytics }) => {
          set.headers['cache-control'] =
            's-maxage=15, stale-while-revalidate=120'

          const [generalStats, integrations] = await Promise.all([
            swapAnalytics.getLandingPageStats(query.chainId),
            getIntegrations(query.chainId),
          ])

          if (generalStats === null) {
            return status(500, 'Analytics could not be calculated')
          }

          return {
            ...generalStats,
            integrations,
          }
        },
        { query: analyticsChainIdQuery },
      )
      .get(
        '/general/landing-page-combined',
        async ({ status, set, swapAnalytics }) => {
          set.headers['cache-control'] =
            's-maxage=15, stale-while-revalidate=120'

          const integrationsQuery = ANALYTICS_SUPPORTED_CHAIN_IDS.map((c) =>
            getIntegrations(c),
          )

          const [generalStats, ...integrationResults] = await Promise.all([
            swapAnalytics.getLandingPageStats(),
            ...integrationsQuery,
          ])

          if (generalStats === null) {
            return status(500, 'Analytics could not be calculated')
          }

          return {
            ...generalStats,
            integrations: integrationResults
              .reduce((sum, val) => sum + Number(val), 0)
              .toString(),
          }
        },
      )
      .get(
        '/general',
        async ({ status, query, set, swapAnalytics }) => {
          set.headers['cache-control'] =
            's-maxage=15, stale-while-revalidate=120'
          const generalStats = await swapAnalytics.getGeneralStats(
            query.chainId,
          )

          if (generalStats === null) {
            return status(500, 'Analytics could not be calculated')
          }

          return generalStats
        },
        { query: analyticsChainIdQuery },
      )
      .group('/admin', (app) =>
        app
          .decorate({
            swapAnalytics: new SwapAnalytics(coreDb, ponderDb),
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
        swapAnalytics: new SwapAnalytics(coreDb, ponderDb),
      })
      .get('/slippage', async ({ swapAnalytics }) => ({
        totalPositiveSlippage:
          await swapAnalytics.getTotalPositiveSlippageOfKnownTokens(),
        totalVolume: await swapAnalytics.getTotalVolumeOfKnownTokens(),
      })),
  )
