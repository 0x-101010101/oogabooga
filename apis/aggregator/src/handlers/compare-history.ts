import { Elysia, t, tAddress } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { comparisonDb } from '../config'

export const compareHistoryHandler = new Elysia({
  prefix: '/compare-history',
})
  .decorate({
    comparisonDb,
  })
  .get(
    '/recent',
    async ({ query: { limit }, comparisonDb }) => {
      try {
        const db = comparisonDb
        const comparisons = db.getRecentComparisons(limit)
        return {
          success: true,
          data: comparisons,
          count: comparisons.length,
        }
      } catch (error) {
        logger.error('Failed to get recent comparisons', error)
        return {
          success: false,
          error: 'Failed to retrieve comparison history',
        }
      }
    },
    {
      query: t.Object({
        limit: t.Optional(
          t.Numeric({ minimum: 1, maximum: 1000, default: 100 }),
        ),
      }),
    },
  )
  .get(
    '/by-tokens',
    async ({ query: { tokenIn, tokenOut, limit }, comparisonDb }) => {
      try {
        const db = comparisonDb
        const comparisons = db.getComparisonsByTokens(tokenIn, tokenOut, limit)
        return {
          success: true,
          data: comparisons,
          count: comparisons.length,
          tokenIn,
          tokenOut,
        }
      } catch (error) {
        logger.error('Failed to get comparisons by tokens', error)
        return {
          success: false,
          error: 'Failed to retrieve comparison history',
        }
      }
    },
    {
      query: t.Object({
        tokenIn: tAddress(),
        tokenOut: tAddress(),
        limit: t.Optional(
          t.Numeric({ minimum: 1, maximum: 1000, default: 50 }),
        ),
      }),
    },
  )
  .get(
    '/by-best-price',
    async ({ query: { bestPrice, limit }, comparisonDb }) => {
      try {
        const db = comparisonDb
        const comparisons = db.getComparisonsByBestPrice(bestPrice, limit)
        return {
          success: true,
          data: comparisons,
          count: comparisons.length,
          bestPrice,
        }
      } catch (error) {
        logger.error('Failed to get comparisons by best price', error)
        return {
          success: false,
          error: 'Failed to retrieve comparison history',
        }
      }
    },
    {
      query: t.Object({
        bestPrice: t.Union([
          t.Literal('oogaBooga'),
          t.Literal('kyberSwap'),
          t.Literal('equal'),
        ]),
        limit: t.Optional(
          t.Numeric({ minimum: 1, maximum: 1000, default: 50 }),
        ),
      }),
    },
  )
  .get('/stats', async ({ comparisonDb }) => {
    try {
      const db = comparisonDb
      const stats = db.getComparisonStats()
      return {
        success: true,
        data: stats,
      }
    } catch (error) {
      logger.error('Failed to get comparison stats', error)
      return {
        success: false,
        error: 'Failed to retrieve comparison statistics',
      }
    }
  })
