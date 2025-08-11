import type { Address } from 'viem'

export interface HyperbeatTokenConfig {
  tokenAddress: Address
  dataFeed: Address
  fee: bigint
  stable: boolean
  price: bigint
  decimals: number
}
