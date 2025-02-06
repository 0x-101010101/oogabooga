import { type FeeHistory, formatUnits } from 'viem'

import {
  avgerage,
  findMax,
  fromWeiToGwei,
  getEIP1559GasFee,
  getMedian,
} from '../Utils'

import { logger } from '@oogabooga/core/logger'
import { getPublicClient } from '../client'
import {
  PRIORITY_FEE_INCREASE_BOUNDARY,
  getDefaultChainOps,
} from '../config/constants'
import type {
  CalculateFeesParams,
  EstimatedGasPrice,
  GasEstimatorOptions,
} from '../types/eip1559'

export class Eip1559GasEstimator {
  public static async estimateFees({
    ...options
  }: GasEstimatorOptions | undefined): Promise<EstimatedGasPrice | undefined> {
    const chainId = options.chainId

    const client = getPublicClient(chainId)
    const defaultOptions = getDefaultChainOps(chainId)

    const feeHistoryOptions =
      options?.feeHistoryOptions ?? defaultOptions.feeHistoryOptions

    try {
      const latestBlock = await client.getBlock()

      if (!latestBlock.baseFeePerGas) {
        throw new Error('[Eip1559GasEstimator]: error fetching Basefee fee')
      }
      const blockCount = feeHistoryOptions.blocksCount
      const minPriority = feeHistoryOptions.minPriority
      const rewardPercentiles = feeHistoryOptions.percentile

      const result = await client.getFeeHistory({
        blockCount,
        rewardPercentiles,
      })
      if (!result) {
        throw new Error('[Eip1559GasEstimator]: error fetching fee history')
      }

      return this.calculateFees({
        block: latestBlock,
        feeHistory: result,
        minPriority,
        blockCount,
      })
    } catch (err: any) {
      logger.warning(`[Eip1559GasEstimator]: estimate Fees error`, err?.message)

      // allow developer to set optional fallback option
      if (options?.fallbackGasPrices) {
        return options.fallbackGasPrices
      }
      return undefined // return undefined so user can handle error gracefully
    }
  }

  private static calculateFees({
    block,
    feeHistory,
    minPriority,
    blockCount,
  }: CalculateFeesParams): EstimatedGasPrice | undefined {
    const estimatedPriorityFee = this.getPriorityFromChain(feeHistory)

    if (!estimatedPriorityFee) {
      throw new Error('[Eip1559GasEstimator]: uanble to get MaxPriorityFee')
    }
    const { highest: maxPriorityFeePerGas } = findMax([
      Number(estimatedPriorityFee) ?? 0,
      minPriority,
    ])

    const baseFee = fromWeiToGwei(block.baseFeePerGas!)
    const maxFeePerGas = baseFee + maxPriorityFeePerGas
    const historyFormatted = this.formatFeeHistory(feeHistory, blockCount)

    const slowPriorityFee = BigInt(
      avgerage(
        historyFormatted.map((b: any) =>
          Number.parseInt(b.priorityFeePerGas[0]),
        ),
      ),
    )
    const avgPriorityFee = BigInt(
      avgerage(
        historyFormatted.map((b: any) =>
          Number.parseInt(b.priorityFeePerGas[1]),
        ),
      ),
    )
    const fastPriorityFee = BigInt(
      avgerage(
        historyFormatted.map((b: any) =>
          Number.parseInt(b.priorityFeePerGas[2]),
        ),
      ),
    )
    const slow = getEIP1559GasFee(block?.baseFeePerGas!, slowPriorityFee)
    const average = getEIP1559GasFee(block?.baseFeePerGas!, avgPriorityFee)
    const fast = getEIP1559GasFee(block?.baseFeePerGas!, fastPriorityFee)

    return {
      maxFeePerGas: maxFeePerGas,
      gasPrices: {
        slow,
        average,
        fast,
      },
    }
  }

  private static getPriorityFromChain(feeHistory: FeeHistory) {
    try {
      const result = this.calculatePriorityFeeEstimate(feeHistory)
      if (!result) {
        throw new Error('[Eip1559GasEstimator]: MaxPriorityFee fee calc error')
      }
      return result
    } catch (err) {
      logger.error(
        `[Eip1559GasEstimator]: error reading maxPriorityFeePerGas`,
        err,
      )
      throw err
    }
  }

  private static calculatePriorityFeeEstimate(feeHistory: FeeHistory) {
    const rewards = feeHistory.reward
      ?.map((r) => Number(formatUnits(r[0], 9)))
      .filter((r) => r > 0)
      .sort()

    if (!rewards) return null

    const percentageIncreases = rewards.reduce<number[]>(
      (acc, curr, i, arr) => {
        if (i !== arr.length - 1) {
          const next = arr[i + 1]
          const percentageIncrease = ((next - curr) / curr) * 100
          acc.push(percentageIncrease)
        }
        return acc
      },
      [],
    )
    const { highest, index } = findMax(percentageIncreases)
    const values =
      highest >= PRIORITY_FEE_INCREASE_BOUNDARY && index >= getMedian(rewards)
        ? rewards.slice(index)
        : rewards

    return values[getMedian(values)]
  }

  private static formatFeeHistory = (
    feeHistory: FeeHistory,
    blocksCount: number,
  ) => {
    let blockNum = Number.parseInt(feeHistory.oldestBlock.toString())
    let index = 0
    const blocks = []
    while (
      blockNum <
      Number.parseInt(feeHistory.oldestBlock.toString()) + blocksCount
    ) {
      blocks.push({
        number: blockNum,
        baseFeePerGas: BigInt(feeHistory.baseFeePerGas[index]),
        gasUsedRatio: Number(feeHistory.gasUsedRatio[index]),
        priorityFeePerGas: feeHistory.reward?.[index].map((x: bigint) => x),
      })
      blockNum += 1
      index += 1
    }
    return blocks
  }
}
