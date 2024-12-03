import { onchainEnum, onchainTable } from '@ponder/core'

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
