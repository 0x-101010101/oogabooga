import {
  ChainId,
  type ChainLiquidityProviders,
  type Token,
} from '@oogabooga/graph'
import type { Address } from 'abitype'
import type { Hex } from 'viem'

export interface FactoryAlgebraDymamicFee {
  address: Address
  provider: ChainLiquidityProviders<AlgebraDymamicFeeSupportedChainIds>
  buyGasCost: number
  sellGasCost: number
}

export interface FactoryAlgebraDymamicFeeFull {
  address: Address
  deployer: Address
  provider: ChainLiquidityProviders<AlgebraDymamicFeeSupportedChainIds>
  initCodeHash: Hex
  buyGasCost: number
  sellGasCost: number
}

export interface PoolInfo {
  address: Address
  token0: Token
  token1: Token
  factory: FactoryAlgebraDymamicFee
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

export enum AlgebraDymamicFeePoolWatcherStatus {
  Failed = 'Failed',
  Nothing = 'Nothing',
  Something = 'Something',
  All = 'All',
}

export interface AlgebraDymamicFeePoolSelfState {
  blockNumber: number
  fee: number // in 1/1_000_000
  reserve0: bigint
  reserve1: bigint
  tick: number
  liquidity: bigint
  sqrtPriceX96: bigint
}

export const AlgebraDymamicFeeSupportedChainIds = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
  ChainId.BOTANIX,
] as const

export type AlgebraDymamicFeeSupportedChainIds =
  (typeof AlgebraDymamicFeeSupportedChainIds)[number]

export type AlgebraDynamicFee =
  | {
      feeType: 'adaptive'
      overrideFee: number
      pluginFee: number
    }
  | {
      feeType: 'sliding'
      buyOverrideFee: number
      sellOverrideFee: number
      buyPluginFee: number
      sellPluginFee: number
    }
