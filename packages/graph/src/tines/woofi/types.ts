import type { Address } from 'viem'
import type { RToken } from '../RPool'

export interface WOOFiTokenState {
  token: RToken
  router: Address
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
