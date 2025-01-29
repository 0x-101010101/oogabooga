import { asc, desc, eq, gt, gte, inArray, lt, lte } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/neon-serverless'
import * as analyticsSchema from './schema/analytics-schema'
import * as historicalPricingSchema from './schema/historical-pricing-schema'
import * as mainSchema from './schema/main-schema'

function createDb(databaseUrl: string) {
  return drizzle(databaseUrl, { schema: mainSchema })
}

function createAnalyticsDb(databaseUrl: string) {
  return drizzle(databaseUrl, { schema: analyticsSchema })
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
