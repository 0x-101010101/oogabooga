import type { ChainId } from 'sushi'
import type { RpcCaller } from '../rpc'
import type { EstimateOracle, EstimatedGasPrice } from './eip1559'
import type { GasPrice } from './legacyTypes'

export type NetworksConfig = {
  rpcUrl: string
  defaultGasPrice: number
  maxGasPrice: number
  blocksCount: number
  percentile: number
}
export type GetTxGasParamsInput = GetGasPriceInput & {
  bumpPercent?: number
}

export type GetTxGasParamsRes =
  | {
      gasPrice: string
    }
  | {
      maxFeePerGas: string
      maxPriorityFeePerGas: string
    }

export type GetGasPriceInput = {
  isLegacy?: boolean
  shouldGetMedian?: boolean
  fallbackGasPrices?: FallbackGasPrices
}

export type FallbackGasPrices = {
  estimated?: EstimatedGasPrice
}

export type GasPricesWithEstimateInput = {
  shouldGetMedian?: boolean
  fallbackGasPrices?: FallbackGasPrices
}

export type GasProviderOptions = {
  chainId?: ChainId
  timeout?: number
  defaultRpc?: string
  blocksCount?: number
  percentile?: number
  blockTime?: number
  shouldCache?: boolean
  minPriority?: number
  fallbackGasPrices?: FallbackGasPrices
}

export type GasPriceWithEstimate = {
  gasPrices: GasPrice
  estimate: EstimatedGasPrice
}

export interface IGasProvider {
  eip1559: EstimateOracle
  fetcher: RpcCaller
  gasPrices: (
    payload: GetGasPriceInput,
  ) => Promise<EstimatedGasPrice | GasPrice>
  getTxGasParams: (payload: GetTxGasParamsInput) => Promise<GetTxGasParamsRes>
}
