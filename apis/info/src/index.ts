import { auth } from '@oogabooga/auth'
import { createElysiaCore, t, tAddress } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'
import { coreDb, db } from './db'
import userTgeData from './files/user-tge-data.json' with { type: 'json' }
import { createNotification, deleteNotification } from './service'
import { getUserMultiplier } from './utils'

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
              tradingReward: 0,
              oogaBucksReward: 0,
              totalReward: 0,
              baseReward: 0,
              address,
              tradeVolume: 0,
              gudbera: false,
              superbera: false,
              genesisbera: false,
              ramensale: false,
              fjordsale: false,
              multiplier: 0,
              swapCount: 0,
            }
          }

          const { airdropAmount, oogabucks, ...rest } = userData
          const multiplier = getUserMultiplier(userData)
          const tradingReward = Number(BigInt(airdropAmount) / 10n ** 18n)
          const oogaBucksReward = Number(BigInt(oogabucks) / 10n ** 18n)

          const baseReward = tradingReward + oogaBucksReward
          const totalReward = baseReward * multiplier
          const bonus = totalReward - baseReward

          return {
            tradingReward,
            oogaBucksReward,
            baseReward,
            totalReward,
            multiplier,
            bonus,
            ...rest,
          }
        },
        {
          query: t.Object({
            address: tAddress(),
          }),
        },
      )
      .get('/user-reward-rank', async ({ set }) => {
        set.headers['cache-control'] = 'public, max-age=31536000, immutable'
        return userTgeData.map((data) => {
          const multiplier = getUserMultiplier(data)
          const airdropAmount = Number(BigInt(data.airdropAmount) / 10n ** 18n)
          const obBucksReward = Number(BigInt(data.airdropAmount) / 10n ** 18n)

          const baseReward = airdropAmount + obBucksReward
          const totalReward = baseReward + multiplier
          const bonus = totalReward - baseReward
          return {
            ...data,
            oggaBucksReward: obBucksReward,
            airdropAmount,
            baseReward,
            totalReward,
            bonus,
          }
        })
      }),
  )
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)

export type InfoApi = typeof app
