import { _ } from '@oogabooga/core/radash'
import { type PgColumn, sql } from '@oogabooga/ponder'
import type { TimeUnit } from './types'

export const getDateBucketPonder = (interval: TimeUnit, timestamp: PgColumn) =>
  sql<Date>`date_trunc('${sql.raw(interval)}', ${timestamp})`

export const getInsertDetails = (inserts: { chainId: string }[]) => {
  const groupedChainInserts = _.group(inserts, ({ chainId }) => chainId)
  return Object.entries(groupedChainInserts)
    .sort(([chainIdA], [chainIdB]) => Number(chainIdA) - Number(chainIdB))
    .map(([chainId, group]) => `${chainId} (${group?.length ?? 0})`)
}
