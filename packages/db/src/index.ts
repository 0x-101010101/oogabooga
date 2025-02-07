import { and, asc, desc, eq, gt, gte, inArray, lt, lte, sql } from 'drizzle-orm'
import { drizzle as neonDrizzle } from 'drizzle-orm/neon-serverless'
import { drizzle } from 'drizzle-orm/postgres-js'
import * as analyticsSchema from './schema/analytics-schema'
import * as coreSchema from './schema/core-schema'
import * as mainSchema from './schema/main-schema'

export type * from './schema/core-schema'

function createDb(databaseUrl: string) {
  return neonDrizzle(databaseUrl, { schema: mainSchema })
}

function createAnalyticsDb(databaseUrl: string) {
  return neonDrizzle(databaseUrl, { schema: analyticsSchema })
}

function createCoreDb(databaseUrl: string) {
  return drizzle(databaseUrl, { schema: coreSchema })
}

type Db = ReturnType<typeof createDb>
type CoreDb = ReturnType<typeof createCoreDb>

export {
  analyticsSchema,
  coreSchema,
  createDb,
  createCoreDb,
  createAnalyticsDb,
  eq,
  inArray,
  gte,
  lte,
  lt,
  gt,
  desc,
  asc,
  and,
  sql,
  type Db,
  type CoreDb,
}
