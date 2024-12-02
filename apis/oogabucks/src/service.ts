import { reliableFetchJson, safeErrorStr, safeResult } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { z } from '@oogabooga/core/zod'
import {
  rewardConfirmations,
  rewardPassphrase,
  rewards,
} from '@oogabooga/database/src/schema/main-schema'
import bip39 from 'bip39'
import { and, desc, eq, isNull } from 'drizzle-orm'
import {
  type Address,
  type PrivateKeyAccount,
  encodeFunctionData,
  hashTypedData,
  parseAbiItem,
  stringToHex,
} from 'viem'
import {
  CONTRACT_DOMAIN,
  PREPEND_PHRASE,
  TWITTER_TOKEN,
  signerAccount,
} from './config'
import { type DB, db } from './db'
import {
  RewardsStatus,
  type RewardsStatusResponse,
  type Signature,
} from './type'

export const createCode = async (db: DB) => {
  // Rate limit check
  if (!(await isUnderCodeCreationRateLimit(db))) {
    return safeErrorStr('Rate limit exceeded')
  }
  for (;;) {
    const newCode = Math.random().toString(36).substring(2, 10)
    if (!(await codeExists(db, newCode))) {
      return safeResult(newCode)
    }
    logger.info('Code already exists', newCode)
  }
}

const RATE_LIMIT_POST_CREATION = 15 * 1000 * 60

export const isUnderCodeCreationRateLimit = async (db: DB) => {
  const result = await db
    .select()
    .from(rewards)
    .orderBy(desc(rewards.createdAt))
    .offset(14)
    .limit(1)
  const timestamp = result[0]?.createdAt
  if (!timestamp) {
    logger.warning('Timestamp not found')
    return true
  }
  return timestamp.getTime() < Date.now() - RATE_LIMIT_POST_CREATION
}

export const codeExists = async (db: DB, code: string) => {
  const codes = await db
    .select()
    .from(rewards)
    .where(({ code: c }) => eq(c, code))
  return codes.length > 0
}

export const codeConfirmed = async (db: DB, code: string) => {
  const codes = await db
    .select()
    .from(rewardConfirmations)
    .where(({ rewardCode }) => eq(rewardCode, code))

  return codes.length > 0
}

export const queryPassphrase = async (
  db: DB,
  code: string,
  userAddress: Address,
) => {
  const users = await db
    .select()
    .from(rewardPassphrase)
    .where(({ rewardCode, address }) =>
      and(eq(rewardCode, code), eq(address, userAddress)),
    )
  if (users.length !== 1) {
    return
  }
  return users[0]
}

export const generatePassphrase = () => {
  const words = bip39.generateMnemonic().split(' ')
  return words.slice(0, 5).join(' ')
}

export const insertReward = async (
  db: DB,
  reward: {
    code: string
    tweetId: string
    twitterUserId: string
    tweetText: string
    twitterUsername: string
    tweetConversationId: string
  },
) =>
  db.insert(rewards).values([
    {
      code: reward.code,
      tweetId: BigInt(reward.tweetId),
      twitterUserId: BigInt(reward.twitterUserId),
      tweetText: reward.tweetText,
      twitterUsername: reward.twitterUsername,
      tweetConversationId: BigInt(reward.tweetConversationId),
    },
  ])

export const insertPassphrase = async (
  db: DB,
  code: string,
  address: Address,
  newPassphrase: string,
) =>
  db.insert(rewardPassphrase).values([
    {
      address,
      rewardCode: code,
      passphrase: newPassphrase,
    },
  ])

export const registerReward = async (db: DB, code: string, tweetId: string) => {
  // Check if code already been used
  if (await codeExists(db, code)) {
    return safeErrorStr('Code already used')
  }

  // Query tweet details
  const [err, res] = await reliableFetchJson(
    z.object({
      data: z.object({
        id: z.string(),
        in_reply_to_user_id: z.string().optional(),
        text: z.string(),
        conversation_id: z.string(),
      }),
      includes: z
        .object({
          users: z.array(
            z.object({
              id: z.string(),
              name: z.string(),
              username: z.string(),
            }),
          ),
        })
        .optional(),
    }),
    new Request(
      `https://api.twitter.com/2/tweets/${tweetId}?expansions=in_reply_to_user_id&tweet.fields=conversation_id`,
      {
        headers: {
          Authorization: `Bearer ${TWITTER_TOKEN}`,
        },
      },
    ),
  )

  if (err) {
    logger.error('Error fetching tweet on claim', err)
    return safeErrorStr('Error fetching tweet')
  }

  const {
    data: { text, in_reply_to_user_id },
    includes,
  } = res

  if (!in_reply_to_user_id) {
    return safeErrorStr('Tweet not a reply')
  }

  if (!includes) {
    logger.warning('Includes not found', { res, code, tweetId })
  }

  // Extract username from tweet
  const replyUser = includes?.users.find(
    (user) => user.id === in_reply_to_user_id,
  )
  if (!replyUser) {
    return safeErrorStr('Reply user not found')
  }

  // Confirm that the code is in the tweet
  if (!text.includes(code)) {
    return safeErrorStr('Code not found in tweet')
  }

  // Register in DB
  await insertReward(db, {
    code,
    tweetId,
    twitterUserId: in_reply_to_user_id,
    tweetText: text,
    twitterUsername: replyUser.username,
    tweetConversationId: res.data.conversation_id,
  })

  return safeResult({
    code,
    tweetId,
    tweetText: text,
    user: replyUser,
  })
}

export const getPendingConfirmations = async (db: DB) =>
  db
    .select({
      code: rewards.code,
      twitterUserId: rewards.twitterUserId,
      tweetId: rewards.tweetId,
      passphrase: rewardPassphrase.passphrase,
      address: rewardPassphrase.address,
      tweetConversationId: rewards.tweetConversationId,
    })
    .from(rewards)
    .leftJoin(
      rewardConfirmations,
      eq(rewards.code, rewardConfirmations.rewardCode),
    )
    .where(() => isNull(rewardConfirmations.passphrase))
    .innerJoin(rewardPassphrase, eq(rewards.code, rewardPassphrase.rewardCode))

const tweetQuerySchema = z.object({
  data: z
    .array(
      z.object({
        id: z.string(),
        text: z.string(),
        referenced_tweets: z.array(
          z.object({ type: z.string(), id: z.string() }),
        ),
      }),
    )
    .optional(),
  meta: z.object({
    result_count: z.number(),
    next_token: z.string().optional(),
    // TODO: handle the case where count is greater than 100
  }),
})

type TweetQuery = z.infer<typeof tweetQuerySchema>

export const queryTweets = async (
  rewards: {
    code: string
    tweetId: string
    twitterUserId: string
    conversationId: string
    passphrases: { passphrase: string; address: Address }[]
  }[],
) => {
  if (rewards.length === 0) {
    logger.info('No rewards to query tweets')
    return safeResult([])
  }
  const completed: NonNullable<TweetQuery['data']> = []

  // Twitter api limit, can only query up to 7 tweets per request
  for (const rewardCluster of _.cluster(rewards, 7)) {
    const query = rewardCluster
      .map(
        ({ twitterUserId, conversationId }) =>
          `(conversation_id%3A${conversationId}%20from%3A${twitterUserId})`,
      )
      .join('%20OR%20')

    // Post needs to prepend with "ooga booga "
    const [err, res] = await reliableFetchJson(
      tweetQuerySchema,
      new Request(
        `https://api.twitter.com/2/tweets/search/recent?query=%22ooga%20booga%20%22%20(${query})&max_results=100&expansions=referenced_tweets.id`,
        {
          headers: {
            Authorization: `Bearer ${TWITTER_TOKEN}`,
          },
        },
      ),
    )

    if (err) {
      logger.error('Error fetching tweets on cron', err)
      // Don't try again but continue with current results
      break
    }

    if (res.meta.next_token) {
      logger.error('Next token not handled', res.meta.next_token)
    }

    completed.push(...(res.data ?? []))
    logger.info(
      `Fetched tweets query:${rewardCluster.length} found:${res.meta.result_count}`,
    )
  }

  if (completed.length === 0) {
    logger.info('No rewards confirmed')
    return safeResult([])
  }

  const rewardsConfirmed = completed
    .map(({ text, referenced_tweets, id }) => {
      if (referenced_tweets.length !== 1) {
        logger.error('Unexpected referenced tweets', {
          text,
          referenced_tweets,
          id,
        })
        return
      }
      const tweetId = referenced_tweets[0].id

      const reward = rewards.find((tweet) => tweet.tweetId === tweetId)

      if (!reward) {
        logger.info('Reward not found', { tweetId, text })
        return
      }

      const passphrase = reward.passphrases.find(({ passphrase }) =>
        text.includes(passphrase),
      )
      if (!passphrase) {
        return
      }
      return {
        code: reward.code,
        ...passphrase,
      }
    })
    .filter((x) => !!x)

  return safeResult(rewardsConfirmed)
}

export const insertConfirmation = async (
  db: DB,
  entries: { passphrase: string; rewardCode: string }[],
) => {
  return db.insert(rewardConfirmations).values(entries)
}

export const getSignature = async (
  account: PrivateKeyAccount,
  code: string,
  recipient: Address,
): Promise<Signature> => {
  const codeHex = stringToHex(code)
  const hash = hashTypedData({
    domain: {
      name: 'OogaBuckDistributer',
      version: '1',
      chainId: CONTRACT_DOMAIN.chainId,
      verifyingContract: CONTRACT_DOMAIN.contract,
    },
    types: {
      Claim: [
        { name: 'code', type: 'bytes8' },
        { name: 'recipient', type: 'address' },
      ],
    },
    primaryType: 'Claim',
    message: { code: codeHex, recipient },
  })

  const signature = await account.sign({ hash })

  const calldata = encodeFunctionData({
    abi: [parseAbiItem('function claim(bytes8, address, bytes)')],
    functionName: 'claim',
    args: [codeHex, signerAccount.address, signature],
  })

  return {
    signature,
    calldata,
    from: recipient,
    to: CONTRACT_DOMAIN.contract,
  }
}

export const getRewardsStatus = async (
  db: DB,
  code: string,
  address: Address,
): Promise<RewardsStatusResponse> => {
  if (!(await codeExists(db, code))) {
    return { status: RewardsStatus.INVALID }
  }

  const confirmation = await db
    .select({
      code: rewards.code,
      recipient: rewardPassphrase.address,
    })
    .from(rewardConfirmations)
    .innerJoin(rewardPassphrase, () =>
      eq(rewardConfirmations.passphrase, rewardPassphrase.passphrase),
    )
    .innerJoin(rewards, () => eq(rewardConfirmations.rewardCode, rewards.code))
    .where(
      and(
        eq(rewardConfirmations.rewardCode, code),
        eq(rewardPassphrase.address, address),
      ),
    )
    .execute()

  if (confirmation.length > 0) {
    if (confirmation.length > 1) {
      logger.warning(`Multiple confirmations found for ${code} and ${address}`)
    }
    const calldata = await getSignature(
      signerAccount,
      code,
      confirmation[0].recipient,
    )
    return {
      status: RewardsStatus.CONFIRMED,
      calldata,
    }
  }

  if (await codeConfirmed(db, code)) {
    return { status: RewardsStatus.CONFIRMED_BY_OTHER_USER }
  }

  const existingPassphrase = await queryPassphrase(db, code, address)

  if (existingPassphrase) {
    return {
      status: RewardsStatus.PENDING,
      passphrase: PREPEND_PHRASE + existingPassphrase.passphrase,
    }
  }

  const newPassphrase = generatePassphrase()
  await insertPassphrase(db, code, address, newPassphrase)

  return {
    status: RewardsStatus.PENDING,
    passphrase: PREPEND_PHRASE + newPassphrase,
  }
}

export const syncConfirmedTweets = async () => {
  logger.info('Sync confirmed tweets job started...')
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
    return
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

  logger.info('Sync confirmed tweets job finished successfully')

  return confirmedRewards
}
