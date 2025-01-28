import type { InferInsertModel } from 'drizzle-orm'
import { numeric, pgTable, serial, timestamp } from 'drizzle-orm/pg-core'
import { address, numericInt } from './main-schema'

export const assets = pgTable('asset_data', {
  id: serial('id').primaryKey(),
  address: address('address').notNull().unique(),
  created_at: timestamp('created_at').defaultNow(),
})

export const priceData = pgTable('price_data', {
  id: serial('id').primaryKey(),
  address: address('address')
    .references(() => assets.address)
    .notNull(),
  block_number: numeric('block_number').notNull().unique(),
  price: numericInt('price').notNull(),
  timestamp: timestamp('timestamp').notNull(),
  created_at: timestamp('created_at').defaultNow(),
})

export type AssetDataEntry = InferInsertModel<typeof priceData>
export type PriceDataEntry = InferInsertModel<typeof priceData>
