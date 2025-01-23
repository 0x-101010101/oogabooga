import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'
import { address, blockNumber, numericInt } from './main-schema'

export const pools = pgTable('pools', {
  id: serial('id').primaryKey(),
  name: text('name'),
  address: address('address').notNull().unique(),
  symbol: text('symbol').notNull(),
  dex: text('dex').notNull(),
  created_at: timestamp('created_at'),
})

export const priceData = pgTable('price_data', {
  id: serial('id').primaryKey(),
  pool_id: numericInt('pool_id')
    .references(() => pools.id)
    .notNull(),
  block_number: blockNumber('block_number').notNull(),
  price: numericInt('price').notNull(),
  timestamp: timestamp('timestamp').notNull(),
  created_at: timestamp('created_at'),
})
