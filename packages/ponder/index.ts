import { createClient } from '@ponder/client'
import { Table, is } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './ponder.schema'

const setDatabaseSchema = <T extends { [name: string]: unknown }>(
  schema: T,
  schemaName: string,
): T => {
  for (const table of Object.values(schema)) {
    if (is(table, Table)) {
      // @ts-ignore solution taken from https://github.com/ponder-sh/ponder/issues/1674
      table[Symbol.for('drizzle:Schema')] = schemaName
    }
  }
  return schema
}

function createPonderDb(databaseUrl: string, schemaId: string) {
  setDatabaseSchema(schema, schemaId)
  return drizzle(databaseUrl, { schema, casing: 'snake_case' })
}

function createPonderClient(databaseUrl: string) {
  return createClient(`${databaseUrl}/sql`, { schema })
}

type PonderDb = ReturnType<typeof createPonderDb>
type PonderClient = ReturnType<typeof createPonderClient>
export { createPonderDb, createPonderClient, type PonderDb, type PonderClient }
