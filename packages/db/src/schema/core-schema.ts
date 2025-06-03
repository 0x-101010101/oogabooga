import {
  bigint,
  boolean,
  char,
  decimal,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { address, blockNumber, numericInt } from './common'

export const apiTierEnum = pgEnum('api_tier', ['basic', 'pro'])

export const apiKeys = pgTable('api_keys', {
  hashedApiKey: char('hashed_api_key', {
    length: 44,
  }).primaryKey(),
  note: text('note'),
  tier: apiTierEnum('api_tier').default('basic'),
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

export const notificationBanners = pgTable('notification_banners', {
  id: serial('id').primaryKey(),
  header: text('header'),
  message: text('message').notNull(),
})

export const dailyVolume = pgTable(
  'daily_volume_data',
  {
    asset_address: address('asset_address').notNull(),
    chain_id: numeric('chain_id').notNull(),
    date: timestamp('date').notNull(),
    volume: numeric('volume').notNull(),
    total_volume: numeric('total_volume').notNull(),
    price: decimal('price').notNull(),
  },
  (table) => [
    primaryKey({
      columns: [
        table.asset_address,
        table.chain_id,
        table.date,
        table.total_volume,
      ],
    }),
    index('idx_asset_date_volume').on(
      table.asset_address,
      table.date,
      table.total_volume,
    ),
    index('idx_chain_date_volume').on(
      table.chain_id,
      table.date,
      table.total_volume,
    ),
  ],
)

export const tokens = pgTable(
  'tokens',
  {
    id: serial('id').primaryKey(),
    chainId: bigint('chain_id', { mode: 'number' }).notNull(),
    address: address('address').notNull(),
    decimals: smallint().notNull(),
    symbol: text('symbol').notNull(),
    name: text('name').notNull(),
    tokenURI: text('token_uri').notNull(),
    created_at: timestamp('created_at').defaultNow(),
    onTwap: boolean('on_twap').notNull().default(true),
  },
  (t) => [unique().on(t.address, t.chainId)],
)

export const tags = pgTable('tags', {
  id: serial('id').primaryKey(),
  label: text('label').notNull().unique(),
})

export const tokenTags = pgTable(
  'token_tags',
  {
    tokenId: integer('token_id').references(() => tokens.id, {
      onDelete: 'cascade',
    }),
    tagId: integer('tag_id').references(() => tags.id, {
      onDelete: 'cascade',
    }),
  },
  (t) => [primaryKey({ columns: [t.tagId, t.tokenId] })],
)

export const oogaRewardsInfo = pgTable('ooga_rewards_info', {
  id: serial('id').primaryKey(),
  chainId: integer('chain_id').notNull(),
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
  totalAllocation: numericInt('total_allocation').notNull(),
  oogaRewards: address('ooga_rewards').notNull(),
  timestamp: integer('timestamp').notNull(),
  blockNumber: blockNumber('block_number').notNull(),
})

export const feesData = pgTable(
  'user_fees_data',
  {
    outputToken: address('output_token').notNull(),
    sender: address('sender').notNull(),
    txFrom: address('tx_from').notNull(),
    txnHash: text('txn_hash').notNull(),
    timetsamp: timestamp('timetsamp').notNull(),
    totalFee: numeric('total_fee').notNull(),
    amountOut: numericInt('amount_out'),
    positiveSlippage: numeric('positive_slippage').notNull(),
    positiveSlippageInUsd: numeric('positive_slippage_in_usd').notNull(),
    executorFee: numeric('executor_fee').notNull(),
    executorFeeInUsd: numeric('executor_fee_in_usd').notNull(),
    feeInAsset: numeric('fee_in_asset').notNull(),
    price: decimal('price'),
  },
  (table) => [
    primaryKey({
      name: 'fees-pk',
      columns: [table.txnHash],
    }),
    uniqueIndex('unique_idx_asset').on(table.txnHash),
    index('idx_asset_tx_hash').on(table.outputToken, table.txnHash),
    index('idx_asset_user').on(table.outputToken, table.sender, table.txFrom),
  ],
)
