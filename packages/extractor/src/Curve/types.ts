import type { Abi, Address, DecodeEventLogReturnType } from 'viem'
export type FactoryIBera = {
  IBERA: Address
  receivor: Address
  updateInterval: number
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
