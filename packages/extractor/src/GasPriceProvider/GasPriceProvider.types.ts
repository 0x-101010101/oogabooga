export enum GAS_PROVIDER_STATUS {
  READY = 'Ready',
  STARTED = 'Started',
}
export type GasPriceProviderState =
  | {
      status: GAS_PROVIDER_STATUS.READY
    }
  | {
      status: GAS_PROVIDER_STATUS.STARTED
      gasPrice: number
      handle: Timer
    }
