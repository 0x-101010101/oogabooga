import type { Address } from 'viem'

export const Currency = {
  USD: 'USD',
  NATIVE: 'NATIVE',
} as const

export type Currency = (typeof Currency)[keyof typeof Currency]

export type PriceRouterResponse = {
  [address: Address]: number
}

export type PriceDataEntry = {
  address: `0x${string}`
  block_number: number
  price: bigint
  timestamp: Date
  id?: number | undefined
  created_at?: Date | null | undefined
}
