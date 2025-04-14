import { auth } from '@oogabooga/auth'
import { createElysiaCore, t, tAddress } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { erc20Abi } from 'viem'
import {
  OB_COMMUNITY_INCENTIVES,
  OB_ECOSYSTEM,
  OB_INVESTORS,
  OB_INVESTORS_HEDGEY,
  OB_OPERATIONS,
  OB_TEAM,
  OOGA,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  client,
} from './config'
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
  .group('/ooga', (app) =>
    app
      .get('total-supply', async () => {
        const x = await client.readContract({
          abi: erc20Abi,
          functionName: 'totalSupply',
          args: [],
          address: OOGA,
        })
        return x.toString()
      })
      .get('circulating-supply', async () => {
        const [
          totalSupply,
          operationsBalance,
          investorsBalance,
          investorHedgey,
          communityIncentivesBalance,
          ecosystemBalance,
          teamBalance,
        ] = await client.multicall({
          allowFailure: false,
          contracts: [
            {
              abi: erc20Abi,
              functionName: 'totalSupply',
              args: [],
              address: OOGA,
            },
            {
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [OB_OPERATIONS],
              address: OOGA,
            },
            {
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [OB_INVESTORS],
              address: OOGA,
            },
            {
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [OB_INVESTORS_HEDGEY],
              address: OOGA,
            },
            {
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [OB_COMMUNITY_INCENTIVES],
              address: OOGA,
            },
            {
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [OB_ECOSYSTEM],
              address: OOGA,
            },
            {
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [OB_TEAM],
              address: OOGA,
            },
          ],
        })
        return (
          totalSupply -
          operationsBalance -
          investorsBalance -
          investorHedgey -
          communityIncentivesBalance -
          ecosystemBalance -
          teamBalance
        ).toString()
      }),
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
