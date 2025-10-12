import { is, Table } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import type { eq, ReadonlyDrizzle } from 'ponder'
import * as schema from './ponder.schema'

export * from 'ponder'

const setDatabaseSchema = <T extends { [name: string]: unknown }>(
  schema: T,
  schemaName: string,
): T => {
  for (const table of Object.values(schema)) {
    if (is(table, Table)) {
      // @ts-expect-error solution taken from https://github.com/ponder-sh/ponder/issues/1674
      table[Symbol.for('drizzle:Schema')] = schemaName
    }
  }
  return schema
}

export type SQL = ReturnType<typeof eq>

function createPonderDb(databaseUrl: string, schemaId: string) {
  setDatabaseSchema(schema, schemaId)
  return drizzle(databaseUrl, {
    schema,
    casing: 'snake_case',
  }) as unknown as ReadonlyDrizzle
}

type PonderDb = ReadonlyDrizzle
export { createPonderDb, type PonderDb }
