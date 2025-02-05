import BigNumber from 'bignumber.js'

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

const getMedian = <T>(arr: T[]): number => {
  return Math.floor(arr.length / 2)
}

const fromWeiToGwei = (amount: number | string | BigNumber): BigNumber => {
  return new BigNumber(amount).dividedBy(1e9).decimalPlaces(9)
}

export { fromWeiToGwei, findMax, getMedian }
