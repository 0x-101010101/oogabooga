import cors from '@elysiajs/cors'
import {
  rewardConfirmations,
  rewardPassphrase,
  rewards,
} from '@oogabooga/database/src/schema/main-schema'
import { createElysiaCore, logger, t, tAddress } from '@oogabooga/utils'
import { eq } from 'drizzle-orm'
import type { Address } from 'viem'
import {
  createCode,
  generatePassphrase,
  getPendingConfirmations,
  getRewardsStatus,
  getSignature,
  insertConfirmation,
  insertPassphrase,
  queryPassphrase,
  queryTweets,
  registerReward,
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
  .post('/rewards/code', async ({ db }) => {
    // TODO: add authentication
    return createCode(db)
  })
  .post(
    '/rewards/register',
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
    '/rewards/passphrase',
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
  .get('rewards/pending', async ({ db }) => {
    const x = await getPendingConfirmations(db)
    return x.map((c) => ({
      ...c,
      twitterUserId: c.twitterUserId.toString(),
      tweetId: c.tweetId.toString(),
      tweetConversationId: c.tweetConversationId.toString(),
    }))
  })
  .get('rewards/confirmed', async ({ db }) => {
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
  .get('rewards/confirmed/:code/calldata', async ({ db, params: { code } }) => {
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
    '/rewards/status',
    async ({ db, body: { code, address } }) =>
      getRewardsStatus(db, code, address),
    {
      body: t.Object({
        code: t.String(),
        address: tAddress(),
      }),
    },
  )
  .post('rewards/confirm', async ({ db, error }) => {
    const pendingConfirmations = await getPendingConfirmations(db)
    // Group all rewards together
    const groupedRewards = new Map<
      string,
      {
        tweetId: string
        conversationId: string
        twitterUserId: string
        passphrases: { passphrase: string; address: Address }[]
      }
    >()

    for (const confirmation of pendingConfirmations) {
      const entry = groupedRewards.get(confirmation.code)
      if (entry) {
        entry.passphrases.push({
          passphrase: confirmation.passphrase,
          address: confirmation.address,
        })
      } else {
        groupedRewards.set(confirmation.code, {
          tweetId: confirmation.tweetId.toString(),
          twitterUserId: confirmation.twitterUserId.toString(),
          conversationId: confirmation.tweetConversationId.toString(),
          passphrases: [
            {
              passphrase: confirmation.passphrase,
              address: confirmation.address,
            },
          ],
        })
      }
    }

    const rewards = [...groupedRewards.entries()].map(([code, rest]) => ({
      code,
      ...rest,
    }))

    const [err, confirmedRewards] = await queryTweets(rewards)
    if (err) {
      logger.error('Error querying tweets', err)
      return error(422, err)
    }
    if (confirmedRewards.length === 0) {
      return []
    }

    await insertConfirmation(
      db,
      confirmedRewards.map((r) => ({
        passphrase: r.passphrase,
        rewardCode: r.code,
      })),
    )

    return confirmedRewards
  })
