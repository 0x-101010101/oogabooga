import { sql } from '@oogabooga/database'
import type { TimeUnit } from './types'

export const getDateBucketPonder = (interval: TimeUnit, timestamp: any) =>
  sql<Date>`date_trunc('${sql.raw(interval)}', ${timestamp})`

export const getBlockNumberRange = (block: bigint) =>
  Array.from({ length: 10 }, (_, i) => block - BigInt(i)).map((bn) =>
    bn.toString(),
  )
