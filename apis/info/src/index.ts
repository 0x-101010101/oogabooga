import { adminPanelAuth } from '@oogabooga/auth'
import { createElysiaCore, t } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { notificationBanners } from '@oogabooga/database'
import { erc20Abi } from 'viem'
import {
  client,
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
  VALID_ADMIN_PANEL_HASHED_KEYS,
} from './config'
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
  .get(
    '/notifications',
    async ({ db, set, status }) => {
      set.headers['cache-control'] = 'no-cache'
      try {
        const res = await db.select().from(notificationBanners)

        return res
      } catch (e) {
        logger.error('Notifications getting failed', e)
        return status(422, 'Error displaying notifications')
      }
    },
    {
      response: {
        200: t.Array(
          t.Object({
            id: t.Number(),
            header: t.Nullable(t.String()),
            message: t.String(),
          }),
        ),
        422: t.String(),
      },
    },
  )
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
          .use(adminPanelAuth(VALID_ADMIN_PANEL_HASHED_KEYS))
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
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)

export type InfoApi = typeof app
