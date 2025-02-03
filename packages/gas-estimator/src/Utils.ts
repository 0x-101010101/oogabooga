import BigNumber from 'bignumber.js'

import {
  BG_ZERO,
  GWEI,
  GWEI_PRECISION,
  PERCENT_MULTIPLIER,
} from './config/constants'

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

const getMedian = <T>(arr: T[]): number => {
  return Math.floor(arr.length / 2)
}

const bumpOnPercent = (value: number, bumpPercent: number): number => {
  return value + (value * bumpPercent) / PERCENT_MULTIPLIER
}

const toGwei = (amount: number | string | BigNumber): BigNumber => {
  return new BigNumber(amount).multipliedBy(GWEI).decimalPlaces(GWEI_PRECISION)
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
  bumpOnPercent,
}
