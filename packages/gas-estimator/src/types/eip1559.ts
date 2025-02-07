import type { Block, FeeHistory } from 'viem'
import type { ChainId, GAS_FEE_TIERS } from '../config/constants'

export interface IGasFee {
  maxFee: number
  maxPriorityFee: number
}
// Define a union type for gasPrices based on gasSpeed
export type EstimatedGasPrice<T extends GAS_FEE_TIERS = GAS_FEE_TIERS> =
  T extends GAS_FEE_TIERS.SLOW
    ? { maxFeePerGas: number; gasPrices: { slow: IGasFee } }
    : T extends GAS_FEE_TIERS.FAST
      ? { maxFeePerGas: number; gasPrices: { fast: IGasFee } }
      : T extends GAS_FEE_TIERS.RAPID
        ? { maxFeePerGas: number; gasPrices: { rapid: IGasFee } }
        : T extends GAS_FEE_TIERS.STANDARD
          ? { maxFeePerGas: number; gasPrices: { average: IGasFee } }
          : {
              maxFeePerGas: number
              gasPrices: { slow: IGasFee; average: IGasFee; fast: IGasFee }
            }

export type EstimateFeesParams = {
  blocksCount: number
  percentile: number
}

export type CalculateFeesParams<T> = {
  block: Block
  feeHistory: FeeHistory
  minPriority: number
  blockCount: number
  gasSpeed?: T
}

export type FeeHistoryOps = {
  blocksCount: number
  percentile: number[]
  minPriority: number
}

export type GasEstimatorOptions = {
  chainId: ChainId
  speed?: GAS_FEE_TIERS
  feeHistoryOptions?: FeeHistoryOps
  fallbackGasPrices?: EstimatedGasPrice
}

export type Config = {
  chainId: ChainId
  feeHistoryOptions: FeeHistoryOps
  fallbackGasPrices?: EstimatedGasPrice
}
