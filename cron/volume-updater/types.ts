import type { Address } from 'viem'

export type VolumeResult = {
  dateBucketSql: Date
  token: Address
  totalVolume: string | null
}

export type PriceResult = {
  address: Address
  block_number: string
  price: string
}

export const timeUnit = ['hour', 'day', 'week', 'month', 'year'] as const
export type TimeUnit = (typeof timeUnit)[number]
