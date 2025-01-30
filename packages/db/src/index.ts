import { asc, desc, eq, gt, gte, inArray, lt, lte } from 'drizzle-orm'
import { drizzle as neonDrizzle } from 'drizzle-orm/neon-serverless'
import { drizzle } from 'drizzle-orm/postgres-js'
import * as analyticsSchema from './schema/analytics-schema'
import * as historicalPricingSchema from './schema/historical-pricing-schema'
import * as mainSchema from './schema/main-schema'

function createDb(databaseUrl: string) {
  return neonDrizzle(databaseUrl, { schema: mainSchema })
}

function createAnalyticsDb(databaseUrl: string) {
  return neonDrizzle(databaseUrl, { schema: analyticsSchema })
}

function createHistoricalPricingDb(databaseUrl: string) {
  return drizzle(databaseUrl, { schema: historicalPricingSchema })
}

type Db = ReturnType<typeof createDb>
type HistoricalPricingDb = ReturnType<typeof createHistoricalPricingDb>

export {
  analyticsSchema,
  historicalPricingSchema,
  createDb,
  createHistoricalPricingDb,
  createAnalyticsDb,
  eq,
  inArray,
  gte,
  lte,
  lt,
  gt,
  desc,
  asc,
  type Db,
  type HistoricalPricingDb,
}
