import { index, onchainEnum, onchainTable, primaryKey, relations } from 'ponder'

export const swapFeeQuotes = onchainTable(
  'swap_fee_quotes',
  (t) => ({
    id: t.text().primaryKey(),
    fee: t.bigint().notNull(),
    quote: t.bigint().notNull(),
    bexQuote: t.bigint().notNull(),
    kodiakQuote: t.bigint().notNull(),
    blockNumber: t.integer().notNull(),
    chainId: t.integer().notNull(),
    contract: t.hex().notNull(),
    logIndex: t.integer().notNull(),
    timestamp: t.timestamp({ withTimezone: true }).notNull(),
    txnHash: t.hex().notNull(),
  }),
  (t) => ({
    chainId: index('swap_fee_quotes_chain_id_index').on(t.chainId),
  }),
)

export const obRewards = onchainTable('ob_rewards', (t) => ({
  id: t.text().primaryKey(),
  amount: t.bigint().notNull(),
  timestamp: t.timestamp({ withTimezone: true }).notNull(),
  txnHash: t.hex().notNull(),
  token: t.hex().notNull(),
}))

export const obRouterSwap = onchainTable(
  'ob_router_swap',
  (t) => ({
    id: t.text().primaryKey(),
    sender: t.hex().notNull(),
    origin: t.hex().notNull(),
    to: t.hex(),
    inputToken: t.hex().notNull(),
    outputToken: t.hex().notNull(),
    inputAmount: t.bigint().notNull(),
    amountOut: t.bigint().notNull(),
    slippage: t.bigint(),
    referralCode: t.int8({ mode: 'number' }),
    logIndex: t.integer().notNull(),
    chainId: t.integer().notNull(),
    contract: t.hex().notNull(),
    blockNumber: t.integer().notNull(),
    timestamp: t.timestamp({ withTimezone: true }).notNull(),
    txnHash: t.hex().notNull(),
  }),
  (t) => ({
    chainId: index('ob_router_swap_chain_id_index').on(t.chainId),
  }),
)

export enum BalancerPoolType {
  ComposableStable = 'ComposableStable',
  Weighted = 'Weighted',
}

export const balancerPoolType = onchainEnum(
  'balancer_pool_type',
  Object.values(BalancerPoolType) as [string, ...string[]],
)

export const balancerFactoryPoolCreation = onchainTable(
  'balancer_factory_pool_creation',
  (t) => ({
    id: t.text().primaryKey(),
    factory: t.hex().notNull(),
    address: t.hex().notNull(),
    vault: t.hex().notNull(),
    poolType: balancerPoolType().notNull(),
  }),
)

export const balancerPoolToken = onchainTable('balancer_pool_token', (t) => ({
  id: t.text().primaryKey(),
  pool: t.hex().notNull(),
  address: t.hex().notNull(),
}))

export const balancerFactoryPoolCreationRelations = relations(
  balancerFactoryPoolCreation,
  ({ many }) => ({
    balancerPoolTokens: many(balancerPoolToken),
  }),
)

export const balancerPoolTokensRelations = relations(
  balancerPoolToken,
  ({ one }) => ({
    pool: one(balancerFactoryPoolCreation, {
      fields: [balancerPoolToken.pool],
      references: [balancerFactoryPoolCreation.address],
    }),
  }),
)

export const bondingRedemptionCreations = onchainTable(
  'bonding_redemption_creations',
  (t) => ({
    id: t.text().primaryKey(),
    address: t.hex().notNull(),
    bOogaAmount: t.bigint().notNull(),
    oogaAmount: t.bigint().notNull(),
    duration: t.bigint().notNull(),
    blockNumber: t.integer().notNull(),
    timestamp: t.timestamp({ withTimezone: true }).notNull(),
    txnHash: t.hex().notNull(),
    contract: t.hex().notNull(),
  }),
)

export const bondingRedemptionFinalizations = onchainTable(
  'bonding_redemption_finalizations',
  (t) => ({
    id: t.text().primaryKey(),
    address: t.hex().notNull(),
    bOogaAmount: t.bigint().notNull(),
    oogaAmount: t.bigint().notNull(),
    blockNumber: t.integer().notNull(),
    timestamp: t.timestamp({ withTimezone: true }).notNull(),
    txnHash: t.hex().notNull(),
    contract: t.hex().notNull(),
  }),
)

export const bondingRedemptionCancellations = onchainTable(
  'bonding_redemption_cancellations',
  (t) => ({
    id: t.text().primaryKey(),
    address: t.hex().notNull(),
    bOogaAmount: t.bigint().notNull(),
    blockNumber: t.integer().notNull(),
    timestamp: t.timestamp({ withTimezone: true }).notNull(),
    txnHash: t.hex().notNull(),
    contract: t.hex().notNull(),
  }),
)

export const uniV3Pool = onchainTable(
  'uni_v3_pool',
  (t) => ({
    factory: t.hex().notNull(),
    chainId: t.integer().notNull(),
    address: t.hex().notNull(),
    token0: t.hex().notNull(),
    token1: t.hex().notNull(),
    tickSpacing: t.integer().notNull(),
    fee: t.integer().notNull(),
  }),
  (t) => ({
    primaryKey: primaryKey({
      columns: [t.chainId, t.address, t.factory],
    }),
  }),
)

export const algebraPool = onchainTable(
  'algebra_pool',
  (t) => ({
    factory: t.hex().notNull(),
    chainId: t.integer().notNull(),
    address: t.hex().notNull(),
    token0: t.hex().notNull(),
    token1: t.hex().notNull(),
  }),
  (t) => ({
    primaryKey: primaryKey({
      columns: [t.chainId, t.address, t.factory],
    }),
  }),
)
