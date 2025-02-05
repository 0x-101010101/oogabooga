import type { ChainId } from 'sushi'

import type { Block, FeeHistory } from 'viem'

export interface IGasFee {
  maxFee: number
  maxPriorityFee: number
}
export type EstimatedGasPrice = {
  maxFeePerGas: number
  gasPrices: {
    slow: IGasFee
    average: IGasFee
    fast: IGasFee
  }
}

export type EstimateFeesParams = {
  blocksCount: number
  percentile: number
}

export type CalculateFeesParams = {
  block: Block
  feeHistory: FeeHistory
}

export type FeeHistoryOps = {
  blocksCount: number
  percentile: number[]
  minPriority: number
}

export type GasEstimatorOptions = {
  chainId: ChainId
  rpcUrl: string
  feeHistoryOptions?: FeeHistoryOps
  fallbackGasPrices?: EstimatedGasPrice
}

export type Config = {
  chainId: ChainId
  rpcUrl: string
  feeHistoryOptions: FeeHistoryOps
  fallbackGasPrices?: EstimatedGasPrice
}
