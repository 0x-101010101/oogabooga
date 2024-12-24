import { sql } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'
import type { TimeUnit } from '../types'

export const getDateBucketPonder = (interval: TimeUnit, timestamp: PgColumn) =>
  sql<Date>`date_trunc('${sql.raw(interval)}', ${timestamp})`
