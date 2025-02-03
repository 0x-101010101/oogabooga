import BigNumber from 'bignumber.js'

import type { Block, FeeHistory } from 'viem'

import { findMax, fromNumberToHex, fromWeiToGwei, getMedian } from '../../Utils'
import type { RpcCaller } from '../../rpc'
import { BG_ZERO, PERCENT_MULTIPLIER } from './constants'

import { logger } from '@oogabooga/core/logger'
import { NETWORKS } from '../../config'
import type {
  CalculateFeesParams,
  Config,
  EstimatedGasPrice,
  GasEstimationOptionsPayload,
} from '../../types/eip1559'
import {
  DEFAULT_PRIORITY_FEE,
  PRIORITY_FEE_INCREASE_BOUNDARY,
} from './constants'

export class Eip1559GasEstimator {
  public readonly configuration: Config
  private readonly fetcher: RpcCaller

  constructor({ fetcher, ...options }: GasEstimationOptionsPayload) {
    this.fetcher = fetcher
    this.configuration = { ...options, minPriority: DEFAULT_PRIORITY_FEE }
  }

  public async estimateFees(
    fallbackGasPrices?: EstimatedGasPrice,
  ): Promise<EstimatedGasPrice> {
    try {
      const { result: latestBlock } = await this.fetcher.makeRpcCall<{
        result: Block
      }>({
        method: 'eth_getBlockByNumber',
        params: ['latest', false],
      })

      if (!latestBlock.baseFeePerGas) {
        throw new Error(
          'An error occurred while fetching current base fee, falling back',
        )
      }

      const baseFee = fromWeiToGwei(latestBlock.baseFeePerGas.toString())

      const blockCount = fromNumberToHex(this.configuration.blocksCount)
      const rewardPercentiles: number[] = [this.configuration.percentile]

      const { result } = await this.fetcher.makeRpcCall<{ result: FeeHistory }>(
        {
          method: 'eth_feeHistory',
          params: [blockCount, 'latest', rewardPercentiles],
        },
      )

      const fees = await this.calculateFees({ baseFee, feeHistory: result })
      return fees
    } catch (err) {
      if (fallbackGasPrices) {
        return fallbackGasPrices
      }
      if (this.configuration.fallbackGasPrices) {
        return this.configuration.fallbackGasPrices
      }
      throw err
    }
  }

  private calculatePriorityFeeEstimate(feeHistory?: FeeHistory) {
    if (!feeHistory) {
      return null
    }

    const rewards = feeHistory.reward
      ?.map((r) => fromWeiToGwei(r[0].toString()))
      .filter((r) => r.isGreaterThan(0))
      .sort()

    if (!rewards) {
      return null
    }

    // Calculate percentage increases from between ordered list of fees
    const percentageIncreases = rewards.reduce<BigNumber[]>(
      (acc, curr, i, arr) => {
        if (i !== arr.length - 1) {
          const next = arr[i + 1]
          const percentageIncrease = next
            .minus(curr)
            .dividedBy(curr)
            .multipliedBy(PERCENT_MULTIPLIER)
          acc.push(percentageIncrease)
        }

        return acc
      },
      [],
    )

    const { highest, index } = findMax(percentageIncreases)
    const values =
      highest.isGreaterThanOrEqualTo(PRIORITY_FEE_INCREASE_BOUNDARY) &&
      index >= getMedian(rewards)
        ? rewards.slice(index)
        : rewards

    return values[getMedian(values)]
  }

  private async getPriorityFromChain(feeHistory?: FeeHistory) {
    try {
      const { result } = await this.fetcher.makeRpcCall<{ result: string }>({
        method: 'eth_maxPriorityFeePerGas',
        params: [],
      })

      return fromWeiToGwei(result)
    } catch (err) {
      logger.warning('Warning', err)
      return this.calculatePriorityFeeEstimate(feeHistory)
    }
  }

  private async calculateFees({
    baseFee,
    feeHistory,
  }: CalculateFeesParams): Promise<EstimatedGasPrice> {
    const estimatedPriorityFee = await this.getPriorityFromChain(feeHistory)

    const { highest: maxPriorityFeePerGas } = findMax([
      estimatedPriorityFee ?? BG_ZERO,
      new BigNumber(this.configuration.minPriority),
    ])
    const maxFeePerGas = baseFee.plus(maxPriorityFeePerGas)

    if (
      this.checkIsGreaterThanMax(maxFeePerGas) ||
      this.checkIsGreaterThanMax(maxPriorityFeePerGas)
    ) {
      throw new Error(
        'Estimated gas fee was much higher than expected, erroring',
      )
    }

    return {
      baseFee: baseFee.toNumber(),
      maxFeePerGas: maxFeePerGas.toNumber(),
      maxPriorityFeePerGas: maxPriorityFeePerGas.toNumber(),
    }
  }

  private checkIsGreaterThanMax(value: BigNumber): boolean {
    return (
      value.isGreaterThanOrEqualTo(
        NETWORKS[this.configuration.chainId]?.maxGasPrice,
      ) || false
    )
  }
}
