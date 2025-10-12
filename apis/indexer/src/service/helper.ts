import { type Column, sql } from '@oogabooga/database'
import { type PgColumn as PgColumnP, sql as sqlP } from '@oogabooga/ponder'
import type { TimeUnit } from '../types'

export const getDateBucket = (interval: TimeUnit, timestamp: Column) =>
  sql<Date>`date_trunc('${sql.raw(interval)}', ${timestamp})`

export const getDateBucketPonder = (interval: TimeUnit, timestamp: PgColumnP) =>
  sqlP<Date>`date_trunc('${sql.raw(interval)}', ${timestamp})`
