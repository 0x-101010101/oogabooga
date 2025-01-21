import { onchainEnum, onchainTable, primaryKey } from 'ponder'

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
  timestamp: t.timestamp({ withTimezone: true }).notNull(),
  txnHash: t.hex().notNull(),
}))

export const obRouterSwap = onchainTable('ob_router_swap', (t) => ({
  id: t.text().primaryKey(),
  sender: t.hex().notNull(),
  // Empty on OBRouterV0
  to: t.hex(),
  inputToken: t.hex().notNull(),
  outputToken: t.hex().notNull(),
  inputAmount: t.bigint().notNull(),
  amountOut: t.bigint().notNull(),
  // Empty on Router
  slippage: t.bigint(),
  // Empty on Router
  referralCode: t.int8({ mode: 'number' }),
  chainId: t.integer().notNull(),
  contract: t.hex().notNull(),
  blockNumber: t.integer().notNull(),
  timestamp: t.timestamp({ withTimezone: true }).notNull(),
  txnHash: t.hex().notNull(),
}))
