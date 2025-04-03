import { auth } from '@oogabooga/auth'
import { createElysiaCore, t, tAddress } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'
import { coreDb, db } from './db'
import userTgeData from './files/user-tge-data.json' with { type: 'json' }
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
    coreDb,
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
  .group('/fees', (app) =>
    app
      .get(
        '/user-rewards',
        async ({ set, query: { address } }) => {
          set.headers['cache-control'] = 'public, max-age=31536000, immutable'

          const userData = userTgeData.find(
            (u) => u.address.toLowerCase() === address.toLowerCase(),
          )
          if (!userData) {
            return {
              address,
              totalAmount: 0,
              airdropAmount: 0,
              oogabucks: 0,
              tradeVolume: 0,
              tradeCount: 0,
              gudbera: false,
              superbera: false,
              genesisbera: false,
              ramensale: false,
              fjordsale: false,
            }
          }

          return userData
        },
        {
          query: t.Object({
            address: tAddress(),
          }),
        },
      )
      .get('/user-reward-rank', async ({ set }) => {
        set.headers['cache-control'] = 'public, max-age=31536000, immutable'
        return userTgeData
          .map((data) => {
            return data
          })
          .sort((a, b) => b.totalAmount - a.totalAmount)
      }),
  )
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)

export type InfoApi = typeof app
