import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as analyticsSchema from './schema/analytics-schema'
import * as mainSchema from './schema/main-schema'

function createDb(databaseUrl: string) {
  const queryClient = postgres(databaseUrl)

  return drizzle(queryClient, { schema: mainSchema })
}

function createAnalyticsDb(databaseUrl: string) {
  const queryClient = postgres(databaseUrl)

  return drizzle(queryClient, { schema: analyticsSchema })
}

const createMigrationDb = (
  databaseUrl: string,
  schema: Record<string, unknown> = mainSchema,
) => {
  // for migration purposes
  const migrationClient = postgres(databaseUrl, { max: 1 })
  return drizzle(migrationClient, { schema })
}

type Db = ReturnType<typeof createDb>
export { createDb, createAnalyticsDb, createMigrationDb, type Db }
