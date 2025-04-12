import {
  bigint,
  decimal,
  index,
  integer,
  numeric,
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
  (table) => ({
    pk: [
      primaryKey({
        columns: [
          table.asset_address,
          table.chain_id,
          table.date,
          table.total_volume,
        ],
      }),
    ],
    idx_asset_date: index('idx_asset_date_volume').on(
      table.asset_address,
      table.date,
      table.total_volume,
    ),
    idx_chain_date: index('idx_chain_date_volume').on(
      table.chain_id,
      table.date,
      table.total_volume,
    ),
  }),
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

export const oogaRewardsProcessingStats = pgTable(
  'ooga_rewards_processing_stats',
  {
    id: serial('id').primaryKey(),
    chainId: integer('chain_id').notNull(),
    lastSynchronizedBlock: blockNumber('last_synchronized_block').notNull(),
    oogaRewards: address('ooga_rewards').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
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
  (table) => ({
    pk: [
      primaryKey({
        name: 'fees-pk',
        columns: [table.txnHash],
      }),
    ],
    uniqueIdx: uniqueIndex('unique_idx_asset').on(table.txnHash),
    idx_asset_tx_hash: index('idx_asset_tx_hash').on(
      table.outputToken,
      table.txnHash,
    ),
    idx_asset_user: index('idx_asset_user').on(
      table.outputToken,
      table.sender,
      table.txFrom,
    ),
  }),
)
