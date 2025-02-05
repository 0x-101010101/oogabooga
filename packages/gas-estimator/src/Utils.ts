import type { FeeHistory } from 'viem'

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

export const formatFeeHistory = (
  result: FeeHistory,
  includePending: boolean,
) => {
  let blockNum = result.oldestBlock
  let index = 0
  const blocks = []
  while (blockNum < Number(result.oldestBlock) + 10) {
    blocks.push({
      number: blockNum,
      baseFeePerGas: Number(result.baseFeePerGas[index]),
      gasUsedRatio: Number(result.gasUsedRatio[index]),
      priorityFeePerGas: result.reward?.[index].map((x) => Number(x)),
    })
    blockNum += 1n
    index += 1
  }
  if (includePending) {
    blocks.push({
      number: 'pending',
      baseFeePerGas: Number(result.baseFeePerGas[10]),
      gasUsedRatio: Number.NaN,
      priorityFeePerGas: [],
    })
  }
  return blocks
}

const getMedian = <T>(arr: T[]): number => {
  return Math.floor(arr.length / 2)
}

const fromWeiToGwei = (amount: bigint) => {
  return Number((Number(amount) / 1e9).toFixed(9))
}

export { fromWeiToGwei, findMax, getMedian }
