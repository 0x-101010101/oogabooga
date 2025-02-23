import { sql } from '@oogabooga/database'
import type { TimeUnit } from './types'

export const getDateBucketPonder = (interval: TimeUnit, timestamp: any) =>
  sql<Date>`date_trunc('${sql.raw(interval)}', ${timestamp})`
