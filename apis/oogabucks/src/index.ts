import cors from '@elysiajs/cors'
import cron, { Patterns } from '@elysiajs/cron'
import {
  rewardConfirmations,
  rewardPassphrase,
  rewards,
} from '@oogabooga/database/src/schema/main-schema'
import { createElysiaCore, logger, t, tAddress } from '@oogabooga/utils'
import { eq } from 'drizzle-orm'
import {
  createCode,
  generatePassphrase,
  getPendingConfirmations,
  getRewardsStatus,
  getSignature,
  insertPassphrase,
  queryPassphrase,
  registerReward,
  syncConfirmedTweets,
} from '~/service'
import {
  PORT,
  PREPEND_PHRASE,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  signerAccount,
} from './config'
import { db } from './db'

logger.init('oogabucks-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

export const app = createElysiaCore({
  port: PORT,
  logger,
  prefix: '',
})
  .use(cors())
  .decorate({
    db,
  })
  .group('rewards', (app) =>
    app
      .post('/code', async ({ db }) => {
        // TODO: add authentication
        return createCode(db)
      })
      .post(
        '/register',
        async ({ body: { code, tweetId }, error }) => {
          // TODO: add authentication
          const [err, res] = await registerReward(db, code, tweetId)
          if (err) return error(422, err)

          return res
        },
        {
          body: t.Object({
            code: t.String(),
            tweetId: t.String(),
          }),
        },
      )
      .put(
        '/passphrase',
        async ({ body: { address, code } }) => {
          const passphrase = await queryPassphrase(db, code, address)
          if (passphrase) {
            return PREPEND_PHRASE + passphrase.passphrase
          }
          // TODO: only add if the code has not been used

          // Create new passphrase if not exist
          const newPassphrase = generatePassphrase()
          await insertPassphrase(db, code, address, newPassphrase)

          return PREPEND_PHRASE + newPassphrase
        },
        {
          body: t.Object({
            code: t.String(),
            address: tAddress(),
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
      })
      .get('/confirmed/:code/calldata', async ({ db, params: { code } }) => {
        const confirmed = await db
          .select({
            code: rewards.code,
            recipient: rewardPassphrase.address,
          })
          .from(rewardConfirmations)
          .innerJoin(rewards, () =>
            eq(rewardConfirmations.rewardCode, rewards.code),
          )
          .innerJoin(
            rewardPassphrase,
            eq(rewardConfirmations.passphrase, rewardPassphrase.passphrase),
          )
          .where(({ code: c }) => eq(c, code))

        if (confirmed.length === 0) {
          return 'NOT_CONFIRMED'
        }

        if (confirmed.length > 1) {
          logger.error('Multiple rewards found for code', code)
          return undefined
        }
        const { recipient } = confirmed[0]

        return getSignature(signerAccount, code, recipient)
      })
      .put(
        '/status',
        async ({ db, body: { code, address } }) =>
          getRewardsStatus(db, code, address),
        {
          body: t.Object({
            code: t.String(),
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
  .group('cron', (app) =>
    app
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
