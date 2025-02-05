import type BigNumber from 'bignumber.js'
import type { ChainId } from 'sushi'

import type { FeeHistory } from 'viem'

export type EstimatedGasPrice = {
  maxFeePerGas: number
  baseFee: number
  maxPriorityFeePerGas: number
}

export type EstimateFeesParams = {
  blocksCount: number
  percentile: number
}

export type CalculateFeesParams = {
  baseFee: BigNumber
  feeHistory: FeeHistory
}

export type FeeHistoryOps = {
  blocksCount: number
  percentile: number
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
