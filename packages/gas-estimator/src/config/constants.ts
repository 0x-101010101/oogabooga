import type { EstimatedGasPrice } from '../types/eip1559'

export const FEE_HISTORY_BLOCKS = 10
export const FEE_HISTORY_PERCENTILE = [25, 50, 75]

export const DEFAULT_BASE_FEE = 20
export const DEFAULT_PRIORITY_FEE = 0.001
export const PRIORITY_FEE_INCREASE_BOUNDARY = 200 // %

export const FALLBACK_ESTIMATE: EstimatedGasPrice = {
  baseFee: DEFAULT_BASE_FEE,
  maxPriorityFeePerGas: DEFAULT_PRIORITY_FEE,
  maxFeePerGas: DEFAULT_PRIORITY_FEE + DEFAULT_BASE_FEE,
}

export const DEFAULT_FEE_HISTORY_OPTONS = {
  blocksCount: FEE_HISTORY_BLOCKS,
  percentile: FEE_HISTORY_PERCENTILE,
  minPriority: DEFAULT_PRIORITY_FEE,
}
