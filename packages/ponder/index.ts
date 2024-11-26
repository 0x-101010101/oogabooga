import { drizzle } from 'drizzle-orm/neon-serverless'

import * as schema from './ponder.schema'

function createPonderDb(databaseUrl: string) {
  return drizzle(databaseUrl, { schema, casing: 'snake_case' })
}

type PonderDb = ReturnType<typeof createPonderDb>
export { createPonderDb, type PonderDb }
