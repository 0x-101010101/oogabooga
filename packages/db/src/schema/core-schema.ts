import type { InferInsertModel } from 'drizzle-orm'
import {
  bigint,
  decimal,
  integer,
  numeric,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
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
