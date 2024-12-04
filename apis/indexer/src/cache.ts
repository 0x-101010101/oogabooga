import { CacheService } from '@oogabooga/core'
import type {
  getGeneralStats,
  getLandingPageStats,
  getNewUsers,
  getReturningUsers,
  getTotalTransactions,
  getTotalUsers,
  getTotalVolumeByToken,
} from './service/analytics'

export const GENERAL_STATS_KEY = 'general_stats' as const
export const LANDING_PAGE_STATS_KEY = 'landing_page_stats' as const
export const TOKEN_VOLUME_STATS_KEY = 'token_volume_stats' as const
export const USERS_NEW_KEY = 'users_new' as const
export const USERS_RETURNING_KEY = 'users_returning' as const
export const USERS_TOTAL_KEY = 'users_total' as const
export const TOTAL_TRANSACTIONS_KEY = 'total_transactions' as const

type StatsKeys =
  | typeof GENERAL_STATS_KEY
  | typeof LANDING_PAGE_STATS_KEY
  | typeof TOKEN_VOLUME_STATS_KEY
  | typeof USERS_NEW_KEY
  | typeof USERS_RETURNING_KEY
  | typeof USERS_TOTAL_KEY
  | typeof TOTAL_TRANSACTIONS_KEY

type StatsValues = {
  [GENERAL_STATS_KEY]: Awaited<ReturnType<typeof getGeneralStats>>
  [LANDING_PAGE_STATS_KEY]: Awaited<ReturnType<typeof getLandingPageStats>>
  [TOKEN_VOLUME_STATS_KEY]: Awaited<ReturnType<typeof getTotalVolumeByToken>>
  [USERS_NEW_KEY]: Awaited<ReturnType<typeof getNewUsers>>
  [USERS_RETURNING_KEY]: Awaited<ReturnType<typeof getReturningUsers>>
  [USERS_TOTAL_KEY]: Awaited<ReturnType<typeof getTotalUsers>>
  [TOTAL_TRANSACTIONS_KEY]: Awaited<ReturnType<typeof getTotalTransactions>>
}

export const cacheService = new CacheService<StatsKeys, StatsValues>({
  [GENERAL_STATS_KEY]: { ttl: 60 * 60_000 },
  [LANDING_PAGE_STATS_KEY]: { ttl: 60 * 60_000 },
  [TOKEN_VOLUME_STATS_KEY]: { ttl: 60 * 60_000 },
  [USERS_NEW_KEY]: { ttl: 60 * 60_000 },
  [USERS_RETURNING_KEY]: { ttl: 60 * 60_000 },
  [USERS_TOTAL_KEY]: { ttl: 60 * 60_000 },
  [TOTAL_TRANSACTIONS_KEY]: { ttl: 60 * 60_000 },
})
