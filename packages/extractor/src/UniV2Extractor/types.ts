import type { ConstantProductPoolCode } from '@oogabooga/graph'
import type { Address } from 'abitype'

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
  poolCode: ConstantProductPoolCode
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
