import type { Address } from 'viem'

export const Currency = {
  USD: 'USD',
  NATIVE: 'NATIVE',
} as const

export type Currency = (typeof Currency)[keyof typeof Currency]

export type PriceRouterResponse = {
  [address: Address]: number
}
