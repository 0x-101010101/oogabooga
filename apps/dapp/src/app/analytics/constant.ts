import type { TimeFrame } from '@/lib/types'
import { TimeUnit } from '@oogabooga/indexer/src/types'

export const FIELD_NAMES: Record<
  string,
  { label: string; format: 'number' | 'usd' }
> = {
  last24hTransactions: { label: '24h Transactions', format: 'number' },
  last24hUsers: { label: '24h Users', format: 'number' },
  last24hVolume: { label: '24h Volume', format: 'usd' },
  totalTransactions: { label: 'Total Transactions', format: 'number' },
  totalUsers: { label: 'Total Users', format: 'number' },
  totalVolume: { label: 'Total Volume', format: 'usd' },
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
