import type { LiquidityProviders, Token } from '@oogabooga/graph'
import type { Address } from 'abitype'
import type { Hex } from 'viem'

export interface FactoryWasabee {
  address: Address
  provider: LiquidityProviders
}

export interface FactoryWasabeeFull {
  address: Address
  deployer: Address
  provider: LiquidityProviders
  initCodeHash: Hex
}

export interface PoolInfo {
  address: Address
  token0: Token
  token1: Token
  factory: FactoryWasabeeFull
}

export enum LogsProcessing {
  NotStarted = 'NotStarted',
  Starting = 'Starting',
  Started = 'Started',
}

export interface PoolCacheRecord {
  address: Address
  token0: Address
  token1: Address
  factory: Address
}

export enum WasabeePoolWatcherStatus {
  Failed = 'Failed',
  Nothing = 'Nothing',
  Something = 'Something',
  All = 'All',
}

export interface WasabeePoolSelfState {
  blockNumber: number
  fee: number // in 1/1_000_000
  reserve0: bigint
  reserve1: bigint
  tick: number
  liquidity: bigint
  sqrtPriceX96: bigint
}
