import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'
import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { address, blockNumber, numericInt } from './main-schema'

export const pools = pgTable('pools', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name'),
  address: address('address').notNull().unique(),
  symbol: text('symbol').notNull(),
  dex: text('dex').notNull(),
  created_at: timestamp('created_at'),
})

export const priceData = pgTable('price_data', {
  id: uuid('id').primaryKey().defaultRandom(),
  pool_id: numericInt('pool_id')
    .references(() => pools.id)
    .notNull(),
  block_number: blockNumber('block_number').notNull(),
  price: numericInt('price').notNull(),
  timestamp: timestamp('timestamp').notNull(),
  created_at: timestamp('created_at'),
})

export type PoolData = InferSelectModel<typeof pools>
export type PriceDataEntry = InferInsertModel<typeof priceData>
