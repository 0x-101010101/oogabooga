import { drizzle } from 'drizzle-orm/postgres-js'
import * as analyticsSchema from './schema/analytics-schema'
import * as mainSchema from './schema/main-schema'

function createDb(databaseUrl: string) {
  return drizzle(databaseUrl, { schema: mainSchema })
}

function createAnalyticsDb(databaseUrl: string) {
  return drizzle(databaseUrl, { schema: analyticsSchema })
}

type Db = ReturnType<typeof createDb>
export { createDb, createAnalyticsDb, type Db }
