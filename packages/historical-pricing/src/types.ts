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
  block_number: string
  price: string
  timestamp: Date
  chain_id: string
  id?: number | undefined
  created_at?: Date | null | undefined
}
