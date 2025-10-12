import { drizzle } from 'drizzle-orm/postgres-js'
import * as analyticsSchema from './schema/analytics-schema'
import * as coreSchema from './schema/core-schema'

export * from 'drizzle-orm'

export * from './schema/core-schema'

function createCoreDb(databaseUrl: string) {
  return drizzle(databaseUrl, { schema: coreSchema })
}

type CoreDb = ReturnType<typeof createCoreDb>

export { analyticsSchema, coreSchema, createCoreDb, type CoreDb }
