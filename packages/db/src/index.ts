import { drizzle as neonDrizzle } from 'drizzle-orm/neon-serverless'
import { drizzle } from 'drizzle-orm/postgres-js'
import * as analyticsSchema from './schema/analytics-schema'
import * as coreSchema from './schema/core-schema'

export * from 'drizzle-orm'

export type * from './schema/core-schema'

function createAnalyticsDb(databaseUrl: string) {
  return neonDrizzle(databaseUrl, { schema: analyticsSchema })
}

function createCoreDb(databaseUrl: string) {
  return drizzle(databaseUrl, { schema: coreSchema })
}

type CoreDb = ReturnType<typeof createCoreDb>

export {
  analyticsSchema,
  coreSchema,
  createCoreDb,
  createAnalyticsDb,
  type CoreDb,
}
