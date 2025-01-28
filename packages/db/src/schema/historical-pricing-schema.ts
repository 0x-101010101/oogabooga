import type { InferInsertModel } from 'drizzle-orm'
import { pgTable, timestamp, uuid } from 'drizzle-orm/pg-core'
import { address, blockNumber, numericInt } from './main-schema'

export const priceData = pgTable('price_data', {
  id: uuid('id').primaryKey().defaultRandom(),
  address: address('address').notNull().unique(),
  block_number: blockNumber('block_number').notNull(),
  price: numericInt('price').notNull(),
  timestamp: timestamp('timestamp').notNull(),
  created_at: timestamp('created_at'),
})

export type PriceDataEntry = InferInsertModel<typeof priceData>
