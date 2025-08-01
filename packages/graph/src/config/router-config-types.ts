import type { Address } from 'viem'

export type RouterConfig = {
  blacklistPools: Address[]
  gasLimit?: number
  newPricing: boolean
}
