import { ChainId, type ChainLiquidityProviders } from '@oogabooga/graph'
import type { RToken } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import type { Hex } from 'viem'

export const VelodromeSupportedChainIds = [ChainId.HYPER_EVM] as const

export type VelodromeSupportedChainIds =
  (typeof VelodromeSupportedChainIds)[number]

export interface FactoryVelodrome<
  T extends VelodromeSupportedChainIds = VelodromeSupportedChainIds,
> {
  address: Address
  initCodeHash: Hex
  stableLiquidityProvider: ChainLiquidityProviders<T>
  volatileLiquidityProvider: ChainLiquidityProviders<T>
  feeType: 'global' | 'getFee' | 'pairFee' // default to 'getFee'
  buyGasCost: number
  sellGasCost: number
}
export type IsSuccess = boolean

export type VelodromePoolState = {
  // Fixed
  token0: RToken
  token1: RToken
  isStable: boolean
  // Variable
  fee: number
  reserve0: bigint
  reserve1: bigint
}

export type VelodromePoolTrackerActive = {
  status: 'ACTIVE'
  address: Address
  factory: FactoryVelodrome
  state: VelodromePoolState
  blockNumber: bigint
}
export type VelodromePoolTrackerEmpty = {
  status: 'EMPTY'
  address: Address
  factory: FactoryVelodrome
}
export type VelodromePoolTrackerIgnored = {
  status: 'IGNORED'
  address: Address
}

export type VelodromePoolTracker =
  | VelodromePoolTrackerActive
  | VelodromePoolTrackerEmpty
  | VelodromePoolTrackerIgnored

export interface PoolCacheRecord {
  address: Address
  factory: Address
}

export type VelodromeGlobalFee = {
  stableFee: number
  volatileFee: number
}
