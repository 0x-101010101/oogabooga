import { sql } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'
import type { TimeUnit } from '../types'

export const getDateBucket = (interval: TimeUnit, timestamp: PgColumn) =>
  sql<Date>`date_trunc('${sql.raw(interval)}', to_timestamp(${timestamp}))`

export const getDateBucketPonder = (interval: TimeUnit, timestamp: PgColumn) =>
  sql<Date>`date_trunc('${sql.raw(interval)}', ${timestamp})`
