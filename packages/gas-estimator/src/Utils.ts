import BigNumber from 'bignumber.js'
import { ethers } from 'ethers'
import type { IGasFee } from './types'
import type { GasFee, GasFeeTracker } from './types'

import {
  BG_ZERO,
  GWEI,
  GWEI_PRECISION,
  PERCENT_MULTIPLIER,
} from './oracle/eip1559/constants'

export async function gasFee(
  provider: ethers.JsonRpcProvider,
  legacy = false,
  priorityFeeBufferPercent = 0,
): Promise<GasFee> {
  if (priorityFeeBufferPercent < 0 || priorityFeeBufferPercent > 1) {
    throw new Error('priorityFeeBufferPercent must be between 0 and 1')
  }
  let [legacyFee, block] = await Promise.all([
    provider.send('eth_gasPrice', []),
    provider.getBlock('latest'),
  ])
  if (legacy) return BigInt(legacyFee)
  block = block as ethers.Block
  if (block.baseFeePerGas) {
    const maxPriorityFee = BigInt(legacyFee) - block.baseFeePerGas
    return getEIP1559GasFee(
      block.baseFeePerGas,
      maxPriorityFee,
      priorityFeeBufferPercent,
    )
  } else {
    throw new Error(
      'Block does not have baseFeePerGas. Please use legacy gas fee.',
    )
  }
}

export async function gasFeeTracker(
  provider: ethers.JsonRpcProvider,
  numberOfBlocks = 10,
  percentilesList: number[] = [25, 50, 75],
): Promise<GasFeeTracker> {
  percentilesList.sort()
  validatePercentiles(percentilesList, 3)
  let [history, block] = await Promise.all([
    provider.send('eth_feeHistory', [
      numberOfBlocks,
      'latest',
      percentilesList,
    ]),
    provider.getBlock('latest'),
  ])
  history = formatFeeHistory(history, numberOfBlocks)
  const slowPriorityFee = BigInt(
    avg(history.map((b: any) => Number.parseInt(b.priorityFeePerGas[0]))),
  )
  const averagePriorityFee = BigInt(
    avg(history.map((b: any) => Number.parseInt(b.priorityFeePerGas[1]))),
  )
  const fastPriorityFee = BigInt(
    avg(history.map((b: any) => Number.parseInt(b.priorityFeePerGas[2]))),
  )

  if (block?.baseFeePerGas) {
    const slow = getEIP1559GasFee(block.baseFeePerGas, slowPriorityFee)
    const average = getEIP1559GasFee(block.baseFeePerGas, averagePriorityFee)
    const fast = getEIP1559GasFee(block.baseFeePerGas, fastPriorityFee)
    return {
      slow: slow,
      average: average,
      fast: fast,
    }
  }
}

export const getEIP1559GasFee = (
  baseFee: bigint,
  maxPriorityFee: bigint,
  priorityFeeBufferPercent = 0,
): IGasFee => {
  const buffer = Math.round(Number(maxPriorityFee) * priorityFeeBufferPercent)
  maxPriorityFee += BigInt(buffer)
  const maxFee = baseFee + maxPriorityFee
  return {
    maxFee: ethers.formatUnits(maxFee, 9),
    maxPriorityFee: ethers.formatUnits(maxPriorityFee, 9),
  }
}

export const validatePercentiles = (percentiles: number[], numElements = 3) => {
  if (percentiles.length !== numElements) {
    throw new Error(`percentilesList must have ${numElements} elements`)
  }
  percentiles.forEach((p) => {
    if (p < 1 || p > 99)
      throw new Error('percentilesList elements must be between 1 and 99')
  })
}

export const avg = (arr: number[]) => {
  const sum = arr.reduce((a, v) => a + v)
  return Math.round(sum / arr.length)
}

export const formatFeeHistory = (result: any, numberOfBlocks: number) => {
  let blockNum = Number.parseInt(result.oldestBlock)
  let index = 0
  const blocks = []
  while (blockNum < Number.parseInt(result.oldestBlock) + numberOfBlocks) {
    blocks.push({
      number: blockNum,
      baseFeePerGas: BigInt(result.baseFeePerGas[index]),
      gasUsedRatio: Number(result.gasUsedRatio[index]),
      priorityFeePerGas: result.reward[index].map((x: bigint) => x),
    })
    blockNum += 1
    index += 1
  }
  return blocks
}

type FindMaxRes = {
  highest: BigNumber
  index: number
}

const findMax = (values: BigNumber[]): FindMaxRes => {
  return values.reduce(
    (acc, curr, index) => {
      const isGreaterThanAcc = curr.isGreaterThan(acc.highest)
      if (isGreaterThanAcc) {
        acc.highest = curr
        acc.index = index
      }
      return acc
    },
    {
      highest: BG_ZERO,
      index: 0,
    },
  )
}

const toGwei = (amount: number | string | BigNumber): BigNumber => {
  return new BigNumber(amount).multipliedBy(GWEI).decimalPlaces(GWEI_PRECISION)
}
const getMedian = <T>(arr: T[]): number => {
  return Math.floor(arr.length / 2)
}

const round = (value: number | string | BigNumber): BigNumber => {
  return new BigNumber(value).decimalPlaces(0, 2)
}

const roundGwei = (value: number | string | BigNumber): BigNumber => {
  return toGwei(value).decimalPlaces(0, 2)
}

const bumpOnPercent = (value: number, bumpPercent: number): number => {
  return value + (value * bumpPercent) / PERCENT_MULTIPLIER
}

const fromWeiToGwei = (amount: number | string | BigNumber): BigNumber => {
  return new BigNumber(amount).dividedBy(GWEI).decimalPlaces(GWEI_PRECISION)
}

const fromNumberToHex = (amount: number | string | BigNumber): string => {
  return `0x${new BigNumber(amount).toString(16)}`
}

const fromGweiToWeiHex = (value: number): string => {
  return fromNumberToHex(
    new BigNumber(value).multipliedBy(GWEI).decimalPlaces(0),
  )
}

export {
  toGwei,
  fromWeiToGwei,
  fromGweiToWeiHex,
  fromNumberToHex,
  findMax,
  getMedian,
  round,
  roundGwei,
  bumpOnPercent,
}
