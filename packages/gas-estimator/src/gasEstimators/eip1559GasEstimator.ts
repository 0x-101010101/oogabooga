import {
  http,
  type FeeHistory,
  type PublicClient,
  createPublicClient,
  formatUnits,
} from 'viem'

import {
  avgerage,
  findMax,
  fromWeiToGwei,
  getEIP1559GasFee,
  getMedian,
} from '../Utils'

import { logger } from '@oogabooga/core/logger'
import type { ChainId } from 'sushi'
import { publicClientConfig } from 'sushi/config'
import {
  DEFAULT_FEE_HISTORY_OPTONS,
  PRIORITY_FEE_INCREASE_BOUNDARY,
} from '../config/constants'
import type {
  CalculateFeesParams,
  Config,
  EstimatedGasPrice,
  GasEstimatorOptions,
} from '../types/eip1559'

export class Eip1559GasEstimator {
  public readonly configuration: Config
  private readonly client: PublicClient

  constructor({ ...options }: GasEstimatorOptions) {
    if (options.feeHistoryOptions) {
      this.configuration = {
        ...options,
        feeHistoryOptions: options.feeHistoryOptions,
      }
    } else {
      this.configuration = {
        ...options,
        feeHistoryOptions: DEFAULT_FEE_HISTORY_OPTONS,
      }
    }

    this.client = createPublicClient({
      ...publicClientConfig[options.chainId as ChainId],
      transport: http(options.rpcUrl),
    })
  }

  public async estimateFees(): Promise<EstimatedGasPrice | undefined> {
    try {
      const latestBlock = await this.client.getBlock()
      if (!latestBlock.baseFeePerGas) {
        throw new Error('[Eip1559GasEstimator]: error fetching Basefee fee')
      }
      const blockCount = this.configuration.feeHistoryOptions.blocksCount
      const rewardPercentiles = this.configuration.feeHistoryOptions.percentile

      const result = await this.client.getFeeHistory({
        blockCount,
        rewardPercentiles,
      })
      return this.calculateFees({ block: latestBlock, feeHistory: result })
    } catch (err) {
      logger.warning(`[Eip1559GasEstimator]: estimateFees error`, err)

      // allow developer to set optional fallback option
      if (this.configuration.fallbackGasPrices) {
        return this.configuration.fallbackGasPrices
      }
      throw err
    }
  }

  private calculateFees({
    block,
    feeHistory,
  }: CalculateFeesParams): EstimatedGasPrice | undefined {
    try {
      const estimatedPriorityFee = this.getPriorityFromChain(feeHistory)

      if (!estimatedPriorityFee) {
        throw new Error('[Eip1559GasEstimator]: uanble to get MaxPriorityFee')
      }
      const { highest: maxPriorityFeePerGas } = findMax([
        Number(estimatedPriorityFee) ?? 0,
        this.configuration.feeHistoryOptions.minPriority,
      ])

      const baseFee = fromWeiToGwei(block.baseFeePerGas!)
      const maxFeePerGas = baseFee + maxPriorityFeePerGas
      const historyFormatted = this.formatFeeHistory(feeHistory)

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
    } catch (error) {
      logger.warning(`[Eip1559GasEstimator]: failed to calc gasFees`, error)
      return undefined // return undefined in err case
    }
  }

  private getPriorityFromChain(feeHistory: FeeHistory) {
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

  private calculatePriorityFeeEstimate(feeHistory: FeeHistory) {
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

  private formatFeeHistory = (feeHistory: FeeHistory) => {
    let blockNum = Number.parseInt(feeHistory.oldestBlock.toString())
    let index = 0
    const blocks = []
    while (
      blockNum <
      Number.parseInt(feeHistory.oldestBlock.toString()) +
        this.configuration.feeHistoryOptions.blocksCount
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
