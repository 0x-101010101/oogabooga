import { z } from '@oogabooga/core/zod'
import { Address as zAddress } from 'abitype/zod'
import type { LiquidityProviders } from 'sushi'
import type { BalV2PoolCore } from 'sushi/tines'
import type { Abi, Address, DecodeEventLogReturnType, Hex } from 'viem'
import type { BalancerV2EventAbiBase } from './abi/BalancerV2Event.abi'

export enum SupportedPoolTypes {
  ComposableStable = 'ComposableStable',
  Weighted = 'Weighted',
}

export type PoolSubgraphData = {
  id: Hex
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

type PoolTrackerAddingBase = {
  status: PoolStatus.AddingPool
  deltas: bigint[]
  tokens: Address[]
  swapEntries: Omit<
    EventTypes<typeof BalancerV2EventAbiBase>['Swap']['args'],
    'poolId'
  >[]
  address: Address
  factory: FactoryBalancerV2
  fee?: number
  startAmpValue?: bigint
  endAmpValue?: bigint
  startAmpTime?: bigint
  endAmpTime?: bigint
  weights?: bigint[]
}

export type PoolTracker =
  | { status: PoolStatus.NoPool }
  | { status: PoolStatus.IgnorePool }
  | PoolTrackerAddingBase
  | {
      core: BalV2PoolCore
      address: Address
      factory: FactoryBalancerV2
      latestBlock: number
      status: PoolStatus.UpdatingPool | PoolStatus.ValidPool
    }

export type ValidOrUpdatingPoolTracker = Extract<
  PoolTracker,
  { status: PoolStatus.UpdatingPool | PoolStatus.ValidPool }
>

export type ValidOrUpdatingOrAddingPoolTracker = Extract<
  PoolTracker,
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
  provider: LiquidityProviders
  vault: Address
}

export type EventHandlerMap<TAbi extends Abi> = {
  [K in EventNames<TAbi>]: (
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventInfo<TAbi, K>['args'],
  ) => void
}

export type EventInfo<
  TAbi extends Abi,
  TEventName extends EventNames<TAbi>,
> = Extract<DecodeEventLogReturnType<TAbi>, { eventName: TEventName }>

export type EventNames<T extends Abi> = Extract<
  T[number],
  { type: 'event' }
>['name']

export type CombinedAbi<TSpecificAbi extends Abi> = [
  ...typeof BalancerV2EventAbiBase,
  ...TSpecificAbi,
]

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
