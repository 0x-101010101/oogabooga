import { z } from '@oogabooga/core/zod'
import type {
  BalancerV2SupportedChainIds,
  ChainLiquidityProviders,
} from '@oogabooga/graph'
import type { BalV2PoolCore } from '@oogabooga/graph/tines'
import { Address as zAddress } from 'abitype/zod'
import type { Abi, Address, DecodeEventLogReturnType } from 'viem'
import type { BalancerV2EventAbiBase } from './abi/BalancerV2Event.abi'

export enum SupportedPoolTypes {
  ComposableStable = 'ComposableStable',
  Weighted = 'Weighted',
  FX = 'FX',
}

export type PoolSubgraphData = {
  id: string
  address: Address
  poolType: SupportedPoolTypes
  tokens: Array<{ address: Address }>
}

export enum PoolStatus {
  NoPool = 'NoPool',
  IgnorePool = 'IgnorePool',
  AddingPool = 'AddingPool',
  ValidPool = 'ValidPool',
  UpdatingPool = 'UpdatingPool',
}

type BaseAddingFields = {
  status: PoolStatus.AddingPool
  deltaEntries: {
    deltas: bigint[]
    tokens: Address[]
    blockNumber: number
  }[]
  swapEntries: (Omit<
    EventTypes<typeof BalancerV2EventAbiBase>['Swap']['args'],
    'poolId'
  > & { blockNumber: number })[]
  address: Address
  factory: FactoryBalancerV2
  feeEntry?: {
    blockNumber: number
    fee: bigint
  }
}

export type ComposableStableAddingFields = {
  startAmpValue: bigint
  endAmpValue: bigint
  startAmpTime: bigint
  endAmpTime: bigint
  tokenRateCache: { rate: bigint; index: number; lastBlock: number }[]
  ampValueLastBlockSnapshot: number
}

export type FXAddingFields = {
  parametersEntry: {
    alpha: bigint
    beta: bigint
    delta: bigint
    epsilon: bigint
    lambda: bigint
    blockNumber: number
  }
  fxOraclePrice: { price: bigint; blockNumber: number; oracle: Address }[]
}

export type PoolTracker<TCustomFields = Record<never, never>> =
  | { status: PoolStatus.NoPool }
  | { status: PoolStatus.IgnorePool }
  | (BaseAddingFields & Omit<TCustomFields, 'status'>)
  | {
      core: BalV2PoolCore
      address: Address
      factory: FactoryBalancerV2
      latestSnapshotBlock: number
      status: PoolStatus.UpdatingPool | PoolStatus.ValidPool
    }

export type ValidOrUpdatingPoolTracker = Extract<
  PoolTracker,
  { status: PoolStatus.UpdatingPool | PoolStatus.ValidPool }
>

export type ValidOrUpdatingOrAddingPoolTracker<
  TCustomFields = Record<never, never>,
> = Extract<
  PoolTracker<TCustomFields>,
  {
    status:
      | PoolStatus.UpdatingPool
      | PoolStatus.ValidPool
      | PoolStatus.AddingPool
  }
>

export type PoolCoreMetadata = {
  address: Address
  poolType: SupportedPoolTypes
  vault: Address
}
export type FactoryBalancerV2 = {
  subgraphUrl: string
  provider: ChainLiquidityProviders<BalancerV2SupportedChainIds>
  vault: Address
}

export type EventHandlerMap<
  TAbi extends Abi,
  TCustomFields = Record<never, never>,
> = {
  [K in EventNames<TAbi>]: (
    poolTracker: ValidOrUpdatingOrAddingPoolTracker<TCustomFields>,
    args: EventInfo<TAbi, K>['args'],
    blockNumber: number,
  ) => void
}

type EventInfo<TAbi extends Abi, TEventName extends EventNames<TAbi>> = Extract<
  DecodeEventLogReturnType<TAbi>,
  { eventName: TEventName }
>

type EventNames<T extends Abi> = Extract<T[number], { type: 'event' }>['name']

export type EventTypes<T extends Abi> = {
  [K in EventNames<T>]: EventInfo<T, K>
}
export const poolSubgraphDataResponseSchema = z.object({
  data: z.object({
    pools: z.array(
      z.object({
        id: z.string(),
        address: zAddress,
        poolType: z.string(),
        tokens: z.array(
          z.object({
            address: zAddress,
          }),
        ),
      }),
    ),
  }),
})

export const poolSubgraphBerachainSwapResponseSchema = z.object({
  data: z.object({
    balancerFactoryPoolCreations: z.object({
      items: z.array(
        z.object({
          id: z.string(),
          address: zAddress,
          poolType: z.string(),
          balancerPoolTokens: z.object({
            items: z.array(
              z.object({
                address: zAddress,
              }),
            ),
          }),
        }),
      ),
      pageInfo: z.object({
        hasNextPage: z.boolean(),
        endCursor: z.string().nullable(),
      }),
    }),
  }),
})
