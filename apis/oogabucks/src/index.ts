import cors from '@elysiajs/cors'
import cron, { Patterns } from '@elysiajs/cron'
import {
  rewardConfirmations,
  rewards,
} from '@oogabooga/database/src/schema/main-schema'
import { createElysiaCore, logger, t, tAddress } from '@oogabooga/utils'
import { eq } from 'drizzle-orm'
import { addRewardAuthorApiKey, auth, checkRateLimit } from './auth'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT, signerAccount } from './config'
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
  port: PORT,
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
            .use(auth)
            .post('/code', async ({ db }) => {
              return createCode(db)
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
                beforeHandle: async ({ hashedApiKey, error }) => {
                  if (!(await checkRateLimit(hashedApiKey))) {
                    return error(401, 'KeyExhausted')
                  }
                },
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
      pattern: Patterns.EVERY_5_MINUTES,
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
        .use(auth)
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
