import {
  bigint,
  char,
  customType,
  integer,
  pgEnum,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core'
import type { Address } from 'viem'

export const apiKeys = pgTable('api_keys', {
  hashedApiKey: char('hashed_api_key', {
    length: 44,
  }).primaryKey(),
  note: text('note'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const requestLogs = pgTable('request_logs', {
  id: serial('id').primaryKey(),
  clientIp: text('client_ip'),
  clientUniqueId: text('client_unique_id'),
  serviceId: text('service_id'),
  route: text('route'),
  responseCode: text('response_code'),
  time: timestamp('time'),
})

export const blockNumber = (columnName: string) =>
  bigint(columnName, { mode: 'number' })

export const address = customType<{ data: Address; driverData: string }>({
  dataType() {
    return 'varchar(42)'
  },
  toDriver(value: Address): string {
    return value as string
  },
  fromDriver(value: string): Address {
    return value as Address
  },
})

export const numericInt = customType<{
  data: bigint
  driverData: string
}>({
  dataType() {
    return 'numeric(78, 0)'
  },
  toDriver(value: bigint): string {
    return value.toString()
  },
  fromDriver(value: string): bigint {
    return BigInt(value)
  },
})

/*
  This is used only to enforce typing on queries done on goldsky created tables.
 */
export const goldskyNumericInt = customType<{
  data: bigint
  driverData: string
}>({
  dataType() {
    return 'numeric'
  },
  toDriver(value: bigint): string {
    return value.toString()
  },
  fromDriver(value: string): bigint {
    return BigInt(value)
  },
})

export const oogaRewardsProcessingStats = pgTable(
  'ooga_rewards_processing_stats',
  {
    id: serial('id').primaryKey(),
    lastSynchronizedBlock: blockNumber('last_synchronized_block').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
)

export const oogaRewardsInfo = pgTable('ooga_rewards_info', {
  id: serial('id').primaryKey(),
  currentDistributionAmount: numericInt(
    'current_distribution_amount',
  ).notNull(),
  currentCycleDistributedAmount: numericInt(
    'current_cycle_distributed_amount',
  ).notNull(),
  pendingAmount: numericInt('pending_amount').notNull(),
  distributedAmount: numericInt('distributed_amount').notNull(),
  accRewardsPerShare: numericInt('acc_rewards_per_share').notNull(),
  lastUpdateTime: numericInt('last_update_time').notNull(),
  cycleRewardsPercent: numericInt('cycle_rewards_percent').notNull(),
  timestamp: integer('timestamp').notNull(),
  blockNumber: blockNumber('block_number').notNull(),
})

export const notificationBanners = pgTable('notification_banners', {
  id: serial('id').primaryKey(),
  header: text('header'),
  message: text('message').notNull(),
})

/* -------------------------------------------------------------------------- */
/*                                 OOGA BUCKS                                 */
/* -------------------------------------------------------------------------- */
export const rewards = pgTable('rewards', {
  code: char('code', { length: 8 }).primaryKey().notNull(),
  twitterUserId: bigint('twitter_user_id', { mode: 'bigint' }).notNull(),
  tweetText: text('tweet_text').notNull(),
  twitterUsername: text('twitter_username').notNull(),
  tweetId: bigint('tweet_id', { mode: 'bigint' }).unique().notNull(),
  tweetConversationId: bigint('tweet_conversation_id', {
    mode: 'bigint',
  }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

export const rewardPassphrase = pgTable('passphrase', {
  passphrase: text('passphrase').primaryKey().notNull(),
  rewardCode: char('reward_code', { length: 8 })
    .references(() => rewards.code)
    .notNull(),
  address: address('address').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

export const rewardConfirmations = pgTable('reward_confirmations', {
  rewardCode: char('reward_code', { length: 8 })
    .primaryKey()
    .references(() => rewards.code)
    .notNull(),
  passphrase: text('passphrase')
    .references(() => rewardPassphrase.passphrase)
    .notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

export const oogaBuckApiKeys = pgTable('ooga_buck_api_keys', {
  hashedApiKey: char('hashed_api_key', {
    length: 44,
  }).primaryKey(),
  user: varchar('user', { length: 10 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const rewardAuthorApiKeys = pgTable('reward_author_api_keys', {
  rewardCode: char('reward_code', { length: 8 })
    .primaryKey()
    .references(() => rewards.code)
    .notNull(),
  oogaBuckHashedApiKey: char('ooga_buck_hashed_api_key', {
    length: 44,
  })
    .references(() => oogaBuckApiKeys.hashedApiKey)
    .notNull(),
})

/* -------------------------------------------------------------------------- */
/*                            FEES CONVERSION                                 */
/* -------------------------------------------------------------------------- */

const feeHolder = pgEnum('fee_holder', ['OB_ROUTER', 'OB_FEE_VAULT'])

export const feesPriceEvolution = pgTable('fees_price_evolution', {
  id: serial('id').primaryKey(),
  tokenAddress: address('address').notNull(),
  price: real().notNull(),
  amountDelta: numericInt().notNull(),
  decimals: integer().notNull(),
  holder: feeHolder().notNull(),
  chainId: integer().notNull(),
})
