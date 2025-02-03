import type { ChainId } from 'sushi'
import type { RpcCaller } from '../rpc'
import type { EstimateOracle, EstimatedGasPrice } from './eip1559'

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

export type GasOracleOptions = {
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
  estimate: EstimatedGasPrice
}

export interface OracleProvider {
  eip1559: EstimateOracle
  fetcher: RpcCaller
  gasPrices: (payload: GetGasPriceInput) => Promise<EstimatedGasPrice>
  getTxGasParams: (payload: GetTxGasParamsInput) => Promise<GetTxGasParamsRes>
}
