import cors from '@elysiajs/cors'
import cron, { Patterns } from '@elysiajs/cron'
import { auth } from '@oogabooga/auth'
import { createElysiaCore, tAddress } from '@oogabooga/core/elysia'
import { t } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import {
  rewardConfirmations,
  rewards,
} from '@oogabooga/database/src/schema/main-schema'
import { eq } from 'drizzle-orm'
import { addRewardAuthorApiKey } from './auth'
import {
  IS_PROD,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  signerAccount,
} from './config'
import { db } from './db'
import {
  createCode,
  getPendingConfirmations,
  getRewardsStatus,
  registerReward,
  syncConfirmedTweets,
} from './service'

logger.init('oogabucks-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)
logger.info(`Starting signer${signerAccount.address}`)

export const app = createElysiaCore({
  logger,
  prefix: '',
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
  .use(cors())
  .decorate({
    db,
  })
  .group('rewards', (app) =>
    app
      .guard(
        {
          tags: ['management'],
          detail: {
            security: [{ bearer: [] }],
          },
        },
        (app) =>
          app
            .use(auth(db))
            .post('/code', async ({ db, error }) => {
              const [err, res] = await createCode(db)
              if (err) return error(422, err)
              return res
            })
            .post(
              '/register',
              async ({ body: { code, tweetId }, error, hashedApiKey }) => {
                const [err, res] = await registerReward(db, code, tweetId)
                if (err) return error(422, err)
                await addRewardAuthorApiKey(code, hashedApiKey)
                return res
              },
              {
                body: t.Object({
                  code: t.String(),
                  tweetId: t.String(),
                }),
              },
            )
            .get('/pending', async ({ db }) => {
              const x = await getPendingConfirmations(db)
              return x.map((c) => ({
                ...c,
                twitterUserId: c.twitterUserId.toString(),
                tweetId: c.tweetId.toString(),
                tweetConversationId: c.tweetConversationId.toString(),
              }))
            })
            .get('/confirmed', async ({ db }) => {
              const confirmed = await db
                .select({
                  code: rewards.code,
                  twitterUsername: rewards.twitterUsername,
                  tweetId: rewards.tweetId,
                  tweetConversationId: rewards.tweetConversationId,
                  passphrase: rewardConfirmations.passphrase,
                  createdAt: rewardConfirmations.createdAt,
                })
                .from(rewardConfirmations)
                .innerJoin(rewards, () =>
                  eq(rewardConfirmations.rewardCode, rewards.code),
                )

              return confirmed.map((c) => ({
                ...c,
                tweetId: c.tweetId.toString(),
                tweetConversationId: c.tweetConversationId.toString(),
              }))
            }),
      )
      .put(
        '/status',
        async ({ db, body: { code, address } }) =>
          getRewardsStatus(db, code, address),
        {
          tags: ['client'],
          body: t.Object({
            code: t.String({
              maxLength: 8,
              minLength: 8,
              pattern: '^[a-z0-9]{8}$',
              address: tAddress(),
            }),
            address: tAddress(),
          }),
        },
      ),
  )
  .use(
    cron({
      name: 'syncConfirms',
      pattern: IS_PROD ? Patterns.EVERY_MINUTE : Patterns.EVERY_DAY_AT_MIDNIGHT,
      run: syncConfirmedTweets,
    }),
  )
  .group(
    'cron',
    {
      tags: ['cron'],
      detail: {
        security: [{ bearer: [] }],
      },
    },
    (app) =>
      app
        .use(auth(db))
        .get(
          '/status',
          ({
            store: {
              cron: { syncConfirms },
            },
          }) => ({
            isBusy: syncConfirms.isBusy(),
            isRunning: syncConfirms.isRunning(),
            isStopped: syncConfirms.isStopped(),
          }),
        )
        .put(
          '/resume',
          ({
            store: {
              cron: { syncConfirms },
            },
          }) => {
            syncConfirms.resume()
          },
        )
        .put(
          '/trigger',
          ({
            store: {
              cron: { syncConfirms },
            },
          }) => {
            logger.info('Manual cron job trigger')
            syncConfirms.trigger()
          },
        )
        .put(
          '/pause',
          ({
            store: {
              cron: { syncConfirms },
            },
          }) => {
            syncConfirms.pause()
          },
        ),
  )
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)
