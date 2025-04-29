import { createClient } from '@ponder/client'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './ponder.schema'

function createPonderDb(databaseUrl: string) {
  return drizzle(databaseUrl, { schema, casing: 'snake_case' })
}

function createPonderClient(databaseUrl: string) {
  return createClient(`${databaseUrl}/sql`, { schema })
}

type PonderDb = ReturnType<typeof createPonderDb>
type PonderClient = ReturnType<typeof createPonderClient>
export { createPonderDb, createPonderClient, type PonderDb, type PonderClient }
