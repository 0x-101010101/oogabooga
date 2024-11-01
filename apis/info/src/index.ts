import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'
import { db } from './db'

logger.init('info-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

export const app = createElysiaCore({
  port: PORT,
  logger,
  prefix: '/info',
})
  .decorate({
    db,
  })
  .get('/notifications', async ({ db }) => {
    try {
      const res = await db.query.notificationBanners.findMany()

      if (!res) {
        logger.error('Failed to fetch notification banners')
        return []
      }

      return res
    } catch (e) {
      logger.error(JSON.stringify(e))
      return []
    }
  })

export type InfoApi = typeof app
