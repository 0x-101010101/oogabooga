import { type FeeHistory, type PublicClient, formatUnits } from 'viem'

import { safeErrorStr, safeResult, safeTry } from '@oogabooga/core'
import {
  avgerage,
  findMax,
  fromWeiToGwei,
  getEIP1559GasFee,
  getMedian,
} from '../Utils'
import {
  type ChainId,
  PRIORITY_FEE_BOUNDARY,
  getDefaultChainOps,
} from '../config/constants'
import {
  type EstimateAllFeesOptions,
  type EstimateFeesOptions,
  txSpeeds,
} from '../types/eip1559'

export abstract class Eip1559GasEstimator {
  public static estimateGasFees(options: EstimateFeesOptions) {
    return this.getFeesByTier(options)
  }

  public static estimateGasFeeAllTiers(options: EstimateAllFeesOptions) {
    const [slowErr, slow] = this.getFeesByTier({ ...options, tier: 'slow' })
    const [stdErr, std] = this.getFeesByTier({ ...options, tier: 'standard' })
    const [fastErr, fast] = this.getFeesByTier({ ...options, tier: 'fast' })
    const [rapidErr, rapid] = this.getFeesByTier({ ...options, tier: 'rapid' })

    if (slowErr) return safeErrorStr(slowErr)
    if (stdErr) return safeErrorStr(stdErr)
    if (fastErr) return safeErrorStr(fastErr)
    if (rapidErr) return safeErrorStr(rapidErr)

    return safeResult({
      maxFeePerGas: slow.maxFeePerGas,
      gasPrices: {
        slow: slow.gasPrice,
        standard: std.gasPrice,
        fast: fast.gasPrice,
        rapid: rapid.gasPrice,
      },
    })
  }

  public static async fetchFeeData(
    client: PublicClient | undefined,
    chainId: ChainId | undefined,
  ) {
    if (!chainId) return safeErrorStr('ChainId is undefined')
    if (!client) return safeErrorStr('Client is undefined')

    const defaultOptions = getDefaultChainOps(chainId)
    const feeHistoryOptions = defaultOptions.feeHistoryOptions

    const [feesError, fees] = await safeTry(client.estimateFeesPerGas())
    if (feesError) return safeErrorStr('failted to get fees')

    const baseFeePerGas = fees.maxFeePerGas - fees.maxPriorityFeePerGas

    const [feeError, feeHistory] = await safeTry(
      client.getFeeHistory({
        blockCount: feeHistoryOptions.blocksCount,
        rewardPercentiles: feeHistoryOptions.percentile,
      }),
    )
    if (feeError) return safeErrorStr('failted to get feeHistory')
    return safeResult({ baseFeePerGas, feeHistory })
  }

  private static getFeesByTier(options: EstimateFeesOptions) {
    const { baseFeePerGas, chainId, feeHistory, tier } = options
    if (!baseFeePerGas) {
      return safeErrorStr('baseFeePerGas is undefined')
    }
    const defaultOptions = getDefaultChainOps(chainId)
    const { minPriority, blocksCount } = defaultOptions.feeHistoryOptions

    const [priorityErr, priorityRes] = this.getPriorityFromChain(feeHistory)
    if (priorityErr) return safeErrorStr(priorityErr)

    const [historyErr, historyRes] = this.formatFeeHistory(
      feeHistory,
      blocksCount,
    )
    if (historyErr) return safeErrorStr('feeHistory is undefined')

    const tierIndex = txSpeeds.findIndex((v) => v === tier)
    const priorityFee = avgerage(
      historyRes.map((b) => Number(b.priorityFeePerGas[tierIndex])),
    )

    const [maxPriorityFee] = findMax([priorityRes, minPriority])
    const maxFeePerGas = fromWeiToGwei(baseFeePerGas) + maxPriorityFee
    const gasPrice = getEIP1559GasFee(baseFeePerGas, BigInt(priorityFee))

    return safeResult({ maxFeePerGas, gasPrice })
  }

  private static getPriorityFromChain(feeHistory: FeeHistory) {
    if (!feeHistory.reward) {
      return safeErrorStr('Fee history has no reward')
    }
    const rewards = feeHistory.reward
      .map((r) => Number(formatUnits(r[0], 9)))
      .filter((r) => r > 0)
      .sort((a, b) => a - b)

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
    const [maxPriorityFee, idx] = findMax(percentageIncreases)

    const values =
      maxPriorityFee >= PRIORITY_FEE_BOUNDARY && idx >= getMedian(rewards)
        ? rewards.slice(idx)
        : rewards

    return safeResult(values[getMedian(values)])
  }

  private static formatFeeHistory = (
    feeHistory: FeeHistory,
    blocksCount: number,
  ) => {
    const { oldestBlock, reward, baseFeePerGas, gasUsedRatio } = feeHistory
    if (!reward) return safeErrorStr('Fee history has no reward')

    const blocks = []
    let index = 0
    let blockNum = Number(oldestBlock)

    while (blockNum < Number(oldestBlock) + blocksCount) {
      blocks.push({
        number: blockNum,
        baseFeePerGas: Number(baseFeePerGas[index]),
        gasUsedRatio: Number(gasUsedRatio[index]),
        priorityFeePerGas: reward?.[index].map((x: bigint) => x),
      })
      blockNum += 1
      index += 1
    }
    return safeResult(blocks)
  }
}
