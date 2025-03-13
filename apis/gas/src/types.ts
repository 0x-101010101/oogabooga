import type { IGasFee } from '@oogabooga/gas-estimator'

export type GasResponse = {
  maxFeePerGas: number
  gasPrices: {
    slow: IGasFee
    standard: IGasFee
    fast: IGasFee
    rapid: IGasFee
  }
}

export type GasCacheResponse = { timestamp: number; gasResult: GasResponse }
