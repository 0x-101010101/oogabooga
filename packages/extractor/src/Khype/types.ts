import type { RToken } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'

export type FactoryKHype = {
  stakingManager: Address
  validatorManager: Address
  khype: Address
  whype: Address
  supplyUpdateInterval: number
}

export type KhypePoolState = {
  token0: RToken
  token1: RToken
  address: Address
  totalStaked: bigint
  tokenSupply: bigint
  totalClaimed: bigint
  minStakeAmount: bigint
  maxStakeAmount: bigint
  totalSlashing: bigint
  totalRewards: bigint
}
