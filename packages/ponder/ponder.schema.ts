import { onchainEnum, onchainTable, primaryKey, relations } from 'ponder'

export const obTradingLedgerBalance = onchainTable(
  'ob_trading_ledger_balance',
  (t) => ({
    player: t.hex().notNull(),
    token: t.hex().notNull(),
    balance: t.bigint().notNull(),
    blockNumberUpdated: t.integer().notNull(),
    timestampUpdated: t.timestamp({ withTimezone: true }).notNull(),
    txnHashUpdated: t.hex().notNull(),
    contract: t.hex().notNull(),
  }),
  (table) => ({
    pk: primaryKey({ columns: [table.player, table.token, table.contract] }),
  }),
)

export const obTradingLedgerSwap = onchainTable(
  'ob_trading_ledger_swap',
  (t) => ({
    id: t.text().primaryKey(),
    player: t.hex().notNull(),
    inputToken: t.hex().notNull(),
    inputAmount: t.bigint().notNull(),
    inputTokenBalance: t.bigint().notNull(),
    outputToken: t.hex().notNull(),
    outputAmount: t.bigint().notNull(),
    outputTokenBalance: t.bigint().notNull(),
    blockNumber: t.integer().notNull(),
    timestamp: t.timestamp({ withTimezone: true }).notNull(),
    txnHash: t.hex().notNull(),
    contract: t.hex().notNull(),
  }),
)

export const obTradingLedgerRegistration = onchainTable(
  'ob_trading_ledger_registration',
  (t) => ({
    id: t.text().primaryKey(),
    player: t.hex().notNull(),
    twitterUsername: t.text().notNull(),
    startingAmount: t.bigint().notNull(),
    blockNumber: t.integer().notNull(),
    timestamp: t.timestamp({ withTimezone: true }).notNull(),
    txnHash: t.hex().notNull(),
    contract: t.hex().notNull(),
  }),
)

export const oogaBuckAction = onchainEnum('ooga_bucks_action', ['mint', 'burn'])

export const oogaBuck = onchainTable('ooga_buck', (t) => ({
  id: t.text().primaryKey(),
  address: t.hex().notNull(),
  action: oogaBuckAction().notNull(),
  amount: t.bigint().notNull(),
  blockNumber: t.integer().notNull(),
  timestamp: t.timestamp({ withTimezone: true }).notNull(),
  txnHash: t.hex().notNull(),
}))

export const swapFeeQuotes = onchainTable('swap_fee_quotes', (t) => ({
  id: t.text().primaryKey(),
  fee: t.bigint().notNull(),
  quote: t.bigint().notNull(),
  bexQuote: t.bigint().notNull(),
  kodiakQuote: t.bigint().notNull(),
  blockNumber: t.integer().notNull(),
  contract: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  timestamp: t.timestamp({ withTimezone: true }).notNull(),
  txnHash: t.hex().notNull(),
}))

export const obRouterSwap = onchainTable('ob_router_swap', (t) => ({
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
}))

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
