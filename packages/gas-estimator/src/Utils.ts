import type { IGasFee } from './types/eip1559'

const findMax = (
  values: number[],
): {
  highest: number
  index: number
} => {
  return values.reduce(
    (acc, curr, index) => {
      const isGreaterThanAcc = curr > acc.highest
      if (isGreaterThanAcc) {
        acc.highest = curr
        acc.index = index
      }
      return acc
    },
    {
      highest: 0,
      index: 0,
    },
  )
}

export const getEIP1559GasFee = (
  baseFee: bigint,
  maxPriorityFee: bigint,
  priorityFeeBufferPercent = 0,
): IGasFee => {
  const buffer = Math.round(Number(maxPriorityFee) * priorityFeeBufferPercent)
  maxPriorityFee = maxPriorityFee + BigInt(buffer)
  const maxFee = baseFee + maxPriorityFee
  return {
    maxFee: fromWeiToGwei(maxFee),
    maxPriorityFee: fromWeiToGwei(maxPriorityFee),
  }
}

const getMedian = <T>(arr: T[]): number => {
  return Math.floor(arr.length / 2)
}

const fromWeiToGwei = (amount: bigint) => {
  return Number((Number(amount) / 1e9).toFixed(9))
}

export const avgerage = (arr: number[]) => {
  const sum = arr.reduce((a, v) => a + v)
  return Math.round(sum / arr.length)
}

export { fromWeiToGwei, findMax, getMedian }
