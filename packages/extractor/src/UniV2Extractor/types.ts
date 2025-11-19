import { ChainId } from '@oogabooga/graph/chain'
import type { ConstantProductPoolCode } from '@oogabooga/graph/router'
import type { Address } from 'abitype'

export const UniV2SupportedChainIds = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
  ChainId.MONAD,
] as const

export type UniV2SupportedChainIds = (typeof UniV2SupportedChainIds)[number]

export enum PoolStatus {
  NoPool = 'NoPool',
  IgnorePool = 'IgnorePool',
  AddingPool = 'AddingPool',
  ValidPool = 'ValidPool',
  UpdatingPool = 'UpdatingPool',
}

export interface PoolStateNotExist {
  status: PoolStatus.NoPool
}
export interface PoolStateIgnorePool {
  status: PoolStatus.IgnorePool
}
export interface PoolStateAddingPool {
  status: PoolStatus.AddingPool
  reserve0: bigint
  reserve1: bigint
}
export interface PoolStateValidPool {
  status: PoolStatus.ValidPool | PoolStatus.UpdatingPool
  poolCode: ConstantProductPoolCode<UniV2SupportedChainIds>
}

export interface PoolCacheRecord {
  address: Address
  token0: Address
  token1: Address
  factory: Address
}

export type PoolState =
  | PoolStateNotExist
  | PoolStateIgnorePool
  | PoolStateAddingPool
  | PoolStateValidPool
