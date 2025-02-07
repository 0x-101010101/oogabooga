import { type FeeHistory, formatUnits } from 'viem'

import {
  avgerage,
  findMax,
  fromWeiToGwei,
  getEIP1559GasFee,
  getMedian,
} from '../Utils'
import { getPublicClient } from '../client'
import {
  GAS_FEE_TIERS,
  PRIORITY_FEE_INCREASE_BOUNDARY,
  getDefaultChainOps,
} from '../config/constants'
import type {
  CalculateFeesParams,
  EstimatedGasPrice,
  GasEstimatorOptions,
  IGasFee,
} from '../types/eip1559'

export class Eip1559GasEstimator {
  public static async estimateFees({
    ...options
  }: GasEstimatorOptions | undefined): Promise<EstimatedGasPrice | undefined> {
    const chainId = options.chainId
    const gasSpeed = options?.speed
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
        gasSpeed,
      })
    } catch (_) {
      // allow developer to set optional fallback option
      if (options?.fallbackGasPrices) {
        return options.fallbackGasPrices
      }
      return undefined // return undefined so user can handle error gracefully
    }
  }

  private static calculateFees<T extends GAS_FEE_TIERS>({
    block,
    feeHistory,
    minPriority,
    blockCount,
    gasSpeed,
  }: CalculateFeesParams<T>): EstimatedGasPrice<T> | undefined {
    const estimatedPriorityFee = this.getPriorityFromChain(feeHistory)

    if (!estimatedPriorityFee) {
      throw new Error('[Eip1559GasEstimator]: unable to get MaxPriorityFee')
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
    const rapidPriorityFee = BigInt(
      avgerage(
        historyFormatted.map((b: any) =>
          Number.parseInt(b.priorityFeePerGas[3]),
        ),
      ),
    )
    const slow = getEIP1559GasFee(block?.baseFeePerGas!, slowPriorityFee)
    const standard = getEIP1559GasFee(block?.baseFeePerGas!, avgPriorityFee)
    const fast = getEIP1559GasFee(block?.baseFeePerGas!, fastPriorityFee)
    const rapid = getEIP1559GasFee(block?.baseFeePerGas!, rapidPriorityFee)

    switch (gasSpeed) {
      case GAS_FEE_TIERS.SLOW: {
        return this.formateReturnValue(maxFeePerGas, { slow })
      }
      case GAS_FEE_TIERS.STANDARD: {
        return this.formateReturnValue(maxFeePerGas, { standard })
      }
      case GAS_FEE_TIERS.FAST: {
        return this.formateReturnValue(maxFeePerGas, { fast })
      }
      case GAS_FEE_TIERS.RAPID: {
        return this.formateReturnValue(maxFeePerGas, { rapid })
      }
      default: {
        return this.formateReturnValue(maxFeePerGas, {
          slow,
          standard,
          fast,
          rapid,
        })
      }
    }
  }

  private static getPriorityFromChain(feeHistory: FeeHistory) {
    try {
      const result = this.calculatePriorityFeeEstimate(feeHistory)
      if (!result) {
        throw new Error('[Eip1559GasEstimator]: MaxPriorityFee fee calc error')
      }
      return result
    } catch (err: any) {
      throw new Error(err)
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

  public static formateReturnValue = <T extends GAS_FEE_TIERS>(
    maxFeePerGas: number,
    gasPrices: {
      slow?: IGasFee
      standard?: IGasFee
      fast?: IGasFee
      rapid?: IGasFee
    },
  ): EstimatedGasPrice<T> => {
    return {
      maxFeePerGas: maxFeePerGas,
      gasPrices,
    } as EstimatedGasPrice<T>
  }
}
