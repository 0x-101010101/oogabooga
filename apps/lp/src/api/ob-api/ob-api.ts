import { CONFIG } from '@/config/env'
import type { GetTokenPricesResult, Stats } from '@/lib/types'

export const getStats = (): Promise<Stats> =>
  fetch(`${CONFIG.OB_API_BASE_URL}/indexer/stats`).then((res) => res.json())

export const getTokenPrices = (): Promise<GetTokenPricesResult> =>
  fetch(`${CONFIG.OB_API_BASE_URL}/route/price/v1/80084`).then((res) =>
    res.json(),
  )
