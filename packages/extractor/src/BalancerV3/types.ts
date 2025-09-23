import { z, zAddress } from '@oogabooga/core/zod'
import { ChainId, type ChainLiquidityProviders } from '@oogabooga/graph'
import type { BalV3StablePoolCore } from '@oogabooga/graph/tines'
import type { Abi } from 'abitype'
import type { Address, DecodeEventLogReturnType } from 'viem'

export enum PoolStatus {
  NoPool = 'NoPool',
  AddingPool = 'AddingPool',
  ValidPool = 'ValidPool',
  UpdatingPool = 'UpdatingPool',
  IgnorePool = 'IgnorePool',
}

export enum SupportedPoolTypes {
  Stable = 'Stable',
  Weighted = 'Weighted',
}

export enum BalancerV3SubgraphPoolType {
  STABLE = 'STABLE',
  WEIGHTED = 'WEIGHTED',
  LIQUIDITY_BOOTSTRAPPING = 'LIQUIDITY_BOOTSTRAPPING',
  RECLAMM = 'RECLAMM',
}

export type FactoryBalancerV3Base = {
  aggregatorRouter: Address
  vault: Address
  provider: ChainLiquidityProviders<BalancerV3SupportedChainIds>
  subgraphUrl: string
}

export type FactoryBalancerV3 = FactoryBalancerV3Base & {
  ratesPollingInterval: number
  surgeHookAddress: Address
  allowedPools: Address[] // temporary fix until slippage issues as sorted out
}

export type FactoryBalancerV3Weighted = FactoryBalancerV3Base

export type PoolCoreMetadata = {
  address: Address
  vault: Address
  poolType: SupportedPoolTypes
}

export type BasePoolTracker = {
  status: PoolStatus
}

export type NoPoolTracker = BasePoolTracker & {
  status: PoolStatus.NoPool
}

export type IgnorePoolTracker = BasePoolTracker & {
  status: PoolStatus.IgnorePool
}

export type ValidPoolTracker = BasePoolTracker & {
  status: PoolStatus.ValidPool | PoolStatus.UpdatingPool
  address: Address
  factory: FactoryBalancerV3
  core: BalV3StablePoolCore
  latestSnapshotBlock: number
}

export type StableAddingFields = {
  // Amplification updates that occurred before pool data was fetched
  ampUpdateEntries?: Array<{
    startValue: bigint
    endValue: bigint
    startTime: bigint
    endTime: bigint
    blockNumber: number
  }>
  // Token rate updates before pool data was fetched
  tokenRateEntries?: Array<{
    rates: bigint[]
    blockNumber: number
  }>
  // Swap fee updates before pool data was fetched
  feeEntry?: {
    fee: bigint
    blockNumber: number
  }
  // Balance changes from liquidity events before pool data was fetched
  liquidityEntries?: Array<{
    deltas: bigint[]
    blockNumber: number
  }>
  // Swaps that occurred before pool data was fetched
  swapEntries: Array<{
    tokenIn: Address
    tokenOut: Address
    amountIn: bigint
    amountOut: bigint
    blockNumber: number
  }>
}

export type AddingPoolTracker = BasePoolTracker & {
  status: PoolStatus.AddingPool
  address: Address
  factory: FactoryBalancerV3
  swapEntries: StableAddingFields['swapEntries']
  liquidityEntries?: StableAddingFields['liquidityEntries']
  feeEntry?: StableAddingFields['feeEntry']
  ampUpdateEntries?: StableAddingFields['ampUpdateEntries']
  tokenRateEntries?: StableAddingFields['tokenRateEntries']
}

export type PoolTracker =
  | NoPoolTracker
  | IgnorePoolTracker
  | ValidPoolTracker
  | AddingPoolTracker

export type ValidOrUpdatingOrAddingPoolTracker =
  | ValidPoolTracker
  | AddingPoolTracker

type EventInfo<TAbi extends Abi, TEventName extends EventNames<TAbi>> = Extract<
  DecodeEventLogReturnType<TAbi>,
  { eventName: TEventName }
>

type EventNames<T extends Abi> = Extract<T[number], { type: 'event' }>['name']

export type EventTypes<T extends Abi> = {
  [K in EventNames<T>]: EventInfo<T, K>
}

export type EventHandlerMap<TAbi extends Abi> = {
  [K in keyof EventTypes<TAbi>]?: (
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<TAbi>[K]['args'],
    blockNumber: number,
  ) => void
}

export const BalancerV3SupportedChainIds = [ChainId.HYPER_EVM]
export type BalancerV3SupportedChainIds =
  (typeof BalancerV3SupportedChainIds)[number]

const balancerV3PoolTokenSchema = z.object({
  address: zAddress,
})

const balancerV3PoolSchema = z.object({
  id: zAddress,
  poolTokens: z.array(balancerV3PoolTokenSchema),
  type: z.enum([
    BalancerV3SubgraphPoolType.STABLE,
    BalancerV3SubgraphPoolType.WEIGHTED,
    BalancerV3SubgraphPoolType.LIQUIDITY_BOOTSTRAPPING,
    BalancerV3SubgraphPoolType.RECLAMM,
  ]),
  address: zAddress,
})

export const balancerV3PoolsResponseSchema = z.object({
  data: z.object({
    poolGetPools: z.array(balancerV3PoolSchema),
  }),
})

export type BalancerV3Pool = z.infer<typeof balancerV3PoolSchema>

export const getChainFilterForSubgraph = (
  chainId: BalancerV3SupportedChainIds,
) => {
  if (chainId === ChainId.HYPER_EVM) {
    return 'HYPEREVM'
  }

  throw new Error(`Unsupported chainId: ${chainId}`)
}

export type BalV3WeightedPoolState = {
  vault: `0x${string}`
  aggregatorRouter: `0x${string}`
  poolAddress: `0x${string}`
  tokens: {
    name: string
    symbol: string
    address: `0x${string}`
    decimals: number
    chainId?: string | number | undefined
    tokenId?: string | undefined
  }[]
  fee: bigint
  reserves: bigint[]
  tokenRates: bigint[]
  normalizedWeights: bigint[]
}
