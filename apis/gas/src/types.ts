import type { IGasFee } from '@oogabooga/gas-estimator'
import type { App } from '.'

export type GasFeesResponse = {
  maxFeePerGas: number
  gasPrices: {
    slow: IGasFee
    standard: IGasFee
    fast: IGasFee
    rapid: IGasFee
  }
}

export type GasPriceResponse = { gasPrice: bigint }

export type GasFeesCacheResponse = {
  timestamp: number
  gasResult: GasFeesResponse
}
export type GasPriceCacheResponse = {
  timestamp: number
  gasResult: GasPriceResponse
}
export type GasAPI = App
