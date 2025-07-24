import type { Token } from '@oogabooga/graph'
import type { Address } from 'viem'

export type FactoryWoofi = {
  quoteToken: Address
  router: Address
  pool: Address
  woofiApiEndpoint: string
  woofiAcceptableStaleness: number
  woofiPollingInterval: number
  feeReceiver: Address
}

export interface WOOFiTokenState {
  router: Address
  token: Token
  price: bigint
  spread: bigint
  coeff: bigint
  woFeasible: boolean
  reserve: bigint
  feeRate: bigint
  maxGamma: bigint
  maxNotionalSwap: bigint
  capBal: bigint
}
