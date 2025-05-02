import type { IBeraPoolCode } from '@oogabooga/graph'
import type { Abi, Address, DecodeEventLogReturnType } from 'viem'

export type FactoryIBera = {
  IBERA: Address
  receivor: Address
  updateInterval: number
}

export type EventsPendingPatch = {
  deposits?: bigint
  totalSupply?: bigint
  feeReceivorBalance?: bigint
  shareholderFees?: bigint
  latestBlockUpdate: bigint
  feeShareholders?: number
}

export enum PoolStatus {
  Valid = 'Valid',
  Updating = 'Updating',
  Adding = 'Adding',
  Invalid = 'Invalid',
}

export type EventInfo<
  TAbi extends Abi,
  TEventName extends EventNames<TAbi>,
> = Extract<DecodeEventLogReturnType<TAbi>, { eventName: TEventName }>

export type EventNames<T extends Abi> = Extract<
  T[number],
  { type: 'event' }
>['name']

export type EventTypes<T extends Abi> = {
  [K in EventNames<T>]: EventInfo<T, K>
}

export type IBeraPoolTracker =
  | {
      poolCode: IBeraPoolCode
      latestBlockUpdate: bigint
      status: PoolStatus.Valid | PoolStatus.Updating
    }
  | {
      status: PoolStatus.Invalid
    }
  | {
      status: PoolStatus.Adding
    }

export type ValidAddingOrUpdatingIBeraPoolTracker = Extract<
  IBeraPoolTracker,
  { status: PoolStatus.Adding | PoolStatus.Valid | PoolStatus.Updating }
>
