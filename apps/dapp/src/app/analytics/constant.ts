import type { TabItem } from '@/components/swap-settings/tabs/settings-tabs'
import type { TimeFrame } from '@/lib/types'
import { TimeUnit } from '@oogabooga/indexer/types'

export const ANALYTICS_PAGE_TABS: TabItem[] = [
  { name: 'Aggregator', value: 'app' },
  { name: 'Ooga Bucks', value: 'oogabucks' },
]

export type AnalyticsFieldFormat = 'number' | 'usd' | 'percent'

export const APP_ANALYTICS_FIELD_NAMES: Record<
  string,
  { label: string; format: AnalyticsFieldFormat }
> = {
  last24hTransactions: { label: '24h Transactions', format: 'number' },
  last24hUsers: { label: '24h Users', format: 'number' },
  last24hVolume: { label: '24h Volume', format: 'usd' },
  totalTransactions: { label: 'Total Transactions', format: 'number' },
  totalUsers: { label: 'Total Users', format: 'number' },
  totalVolume: { label: 'Total Volume', format: 'usd' },
}

export const OB_ANALYTICS_FIELD_NAMES: Record<
  string,
  { label: string; format: AnalyticsFieldFormat }
> = {
  holdingAmount: { label: 'Total Held', format: 'number' },
  holdingRate: { label: 'Hold Rate', format: 'percent' },
  totalBurnVolume: { label: 'Total Redemptions', format: 'number' },
  totalMintVolume: { label: 'Total Minted', format: 'number' },
}

export const TIMEFRAME_OPTIONS: { name: string; value: TimeFrame }[] = [
  { name: '1D', value: 'day' },
  { name: '1W', value: 'week' },
  { name: '1M', value: 'month' },
  { name: '3M', value: 'year' },
]

export const USERS_LABELS = {
  newUsers: 'New Users',
  returningUsers: 'Returning Users',
  totalUsers: 'Total Users',
}

export const DEFAULT_TIMEFRAME = TimeUnit.Day
