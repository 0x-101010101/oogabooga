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

export const avg = (arr: number[]) => {
  const sum = arr.reduce((a, v) => a + v)
  return Math.round(sum / arr.length)
}

export { fromWeiToGwei, findMax, getMedian }
