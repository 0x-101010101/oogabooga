import type { Address } from 'viem'
import type { App } from './index.ts'

export const timeUnit = ['hour', 'day', 'week', 'month', 'year'] as const
export type TimeUnit = (typeof timeUnit)[number]

export type IndexerAPI = App

export type CurrencyVolumeStats = {
  totalVolume: number
  last24hVolume?: number
  dateBucket: Date
  token: Address
}
