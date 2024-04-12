import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { DATABASE_URL } from '~/config'
import * as schema from './schema'

// for query purposes
const queryClient = postgres(DATABASE_URL)
const db = drizzle(queryClient, { schema })

export { db }
