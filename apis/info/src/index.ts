import { auth } from '@oogabooga/auth'
import { createElysiaCore, t } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'
import { db } from './db'
import { createNotification, deleteNotification } from './service'

logger.init('info-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

export const app = createElysiaCore({
  logger,
  prefix: '/info',
  swaggerOptions: {
    documentation: {
      components: {
        securitySchemes: {
          bearer: {
            type: 'http',
            scheme: 'bearer',
          },
        },
      },
    },
  },
})
  .decorate({
    db,
  })
  .get('/notifications', async ({ db, set }) => {
    try {
      set.headers['cache-control'] = 'no-cache'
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
  .group('/admin', (app) =>
    app.guard(
      {
        tags: ['admin'],
        detail: {
          security: [{ bearer: [] }],
        },
      },
      (app) =>
        app
          .use(auth(db))
          .post(
            '/create',
            async ({ db, body: { header, message } }) => {
              return createNotification(db, header, message)
            },
            {
              body: t.Object({
                header: t.String(),
                message: t.String(),
              }),
            },
          )
          .post(
            '/delete',
            async ({ db, body: { id } }) => {
              return deleteNotification(db, id)
            },
            {
              body: t.Object({
                id: t.Numeric(),
              }),
            },
          ),
    ),
  )
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)

export type InfoApi = typeof app
