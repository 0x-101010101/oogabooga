import type { ChainLiquidityProviders } from '@oogabooga/graph'
import type { BinMap, RToken } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'

export enum LFJVersion {
  V1 = 0,
  V2 = 1,
  V2_1 = 2,
  V2_2 = 3,
}
export type FactoryHyperBrick = {
  factory: Address
  router: Address
  pairImplementation: Address
  binSteps: number[]
  defaultBinThreshold: bigint
  provider: ChainLiquidityProviders
  buyGasCost: number
  sellGasCost: number
  version: LFJVersion
}

export interface HyperBrickPoolCacheRecord {
  address: Address
  token0: Address
  token1: Address
  factory: Address
  binFLen: number
  binBLen: number
}

export type HyperBrickPoolState = {
  token0: RToken
  token1: RToken
  address: Address
  factory: Address
  reserve0: bigint
  reserve1: bigint
  activeId: number
  binStep: number
  baseFactorBps: bigint
  binsF: BinMap
  binsB: BinMap
  isValidPairX: boolean
  isValidPairY: boolean
  /** Block number when this pool state was last updated */
  lastUpdatedBlock: bigint
  /** Whether the pool state is stale and needs to be refreshed before quoting */
  isStale: boolean
}

export type Bin = {
  id: number
  reserveX: bigint
  reserveY: bigint
  priceQ128x128: bigint
  nextForY: number
  nextForX: number
}
