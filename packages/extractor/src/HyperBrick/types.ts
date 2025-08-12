import type { BinMap, RToken } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'

export type FactoryHyperBrick = {
  factory: Address
  router: Address
  pairImplementation: Address
  binSteps: number[]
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
  reserve0: bigint
  reserve1: bigint
  activeId: number
  binStep: number
  baseFactorBps: bigint
  binsF: BinMap
  binsB: BinMap
  isValidPair: boolean
}
