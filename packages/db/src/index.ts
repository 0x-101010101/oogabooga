import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const createDb = (databaseUrl: string) => {
  // for query purposes
  const queryClient = postgres(databaseUrl)
  return drizzle(queryClient, { schema })
}

const createMigrationDb = (databaseUrl: string) => {
  // for migration purposes
  const migrationClient = postgres(databaseUrl, { max: 1 })
  return drizzle(migrationClient, { schema })
}

type Db = ReturnType<typeof createDb>
export { schema, createDb, createMigrationDb, type Db }
