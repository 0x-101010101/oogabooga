import type { InferInsertModel } from 'drizzle-orm'
import {
  decimal,
  numeric,
  pgTable,
  serial,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'
import { address } from './main-schema'

export const assets = pgTable('asset_data', {
  id: serial('id').primaryKey(),
  address: address('address').notNull().unique(),
  chain_id: numeric('chain_id').notNull(),
  created_at: timestamp('created_at').defaultNow(),
})

export const priceData = pgTable(
  'price_data',
  {
    id: serial('id').primaryKey(),
    address: address('address')
      .references(() => assets.address)
      .notNull(),
    block_number: numeric('block_number').notNull(),
    chain_id: numeric('chain_id').notNull(),
    price: decimal('price').notNull(),
    timestamp: timestamp('timestamp').notNull(),
    created_at: timestamp('created_at').defaultNow(),
  },
  (table) => {
    return {
      unique_block_number: unique('uniqueBlockNumber').on(
        table.block_number,
        table.address,
        table.chain_id,
      ),
    }
  },
)

export type AssetDataEntry = InferInsertModel<typeof priceData>
export type PriceDataEntry = InferInsertModel<typeof priceData>
