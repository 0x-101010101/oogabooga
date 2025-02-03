import type BigNumber from 'bignumber.js'

import type { FeeHistory } from 'viem'
import type { RpcCaller } from '../rpc'

export type EstimatedGasPrice = {
  maxFeePerGas: number
  baseFee: number | undefined
  maxPriorityFeePerGas: number
}

export type EstimateFeesParams = {
  blocksCount: number
  percentile: number
}

export type CalculateFeesParams = {
  baseFee: BigNumber
  feeHistory?: FeeHistory
}

export type Options = {
  chainId: number
  blocksCount: number
  percentile: number
  blockTime: number
  fallbackGasPrices: EstimatedGasPrice | undefined
}

export type GasEstimationOptionsPayload = Options & {
  fetcher: RpcCaller
}

export type Config = Required<Options> & {
  fallbackGasPrices?: EstimatedGasPrice
  minPriority: number
}
export abstract class EstimateOracle {
  public configuration: Config | undefined
  public abstract estimateFees(
    fallbackGasPrices?: EstimatedGasPrice,
  ): Promise<EstimatedGasPrice>
}
