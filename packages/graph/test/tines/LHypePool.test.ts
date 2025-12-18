import { beforeEach, describe, expect, it } from 'vitest'
import { LHypeRPool, type RToken } from '../../src/tines'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const WHYPE: RToken = {
  name: 'WHYPE',
  symbol: 'WHYPE',
  address: '0x5555555555555555555555555555555555555555',
  decimals: 18,
  chainId: 999,
  tokenId: '999_0x5555555555555555555555555555555555555555',
}

const KHYPE: RToken = {
  name: 'KHYPE',
  symbol: 'KHYPE',
  address: '0xfD739d4e423301CE9385c1fb8850539D657C296D',
  decimals: 18,
  chainId: 999,
  tokenId: '999_0xfD739d4e423301CE9385c1fb8850539D657C296D',
}

const LHYPE: RToken = {
  name: 'LHYPE',
  symbol: 'LHYPE',
  address: '0x5748ae796AE46A4F1348a1693de4b50560485562',
  decimals: 18,
  chainId: 999,
  tokenId: '999_0x5748ae796AE46A4F1348a1693de4b50560485562',
}

const LHYPE_DEPOSITOR_ADDRESS = '0x6e358dd1204c3fb1D24e569DF0899f48faBE5337'

describe('LHypeRPool', () => {
  let wHypePool: LHypeRPool
  let kHypePool: LHypeRPool

  beforeEach(() => {
    wHypePool = new LHypeRPool({
      address: LHYPE_DEPOSITOR_ADDRESS,
      token0: WHYPE,
      token1: LHYPE,
      accountantExchangeRate: BigInt('1010513267592267947'),
      exchangeRateInQuoteDecimals: BigInt('0'),
      isPeggedToBase: 0,
    })

    kHypePool = new LHypeRPool({
      address: LHYPE_DEPOSITOR_ADDRESS,
      token0: KHYPE,
      token1: LHYPE,
      accountantExchangeRate: BigInt('1010513267592267947'),
      exchangeRateInQuoteDecimals: BigInt('1000826447457703610'),
      isPeggedToBase: 0,
    })
  })

  it(`should calc out by in ${WHYPE.symbol} -> ${LHYPE.symbol}`, () => {
    const amountIn = 10 ** 18
    const expectedAmountOut = BigInt('989596111273909620')
    const value = wHypePool.calcOutByIn(amountIn, true)
    expect(value.out).toBe(Number(expectedAmountOut))
  })

  it(`should calc in by out ${LHYPE.symbol} -> ${WHYPE.symbol}`, () => {
    const amountOut = BigInt('989596111273909620')
    const amountIn = 10 ** 18
    const value = wHypePool.calcInByOut(Number(amountOut), true)
    expect(value.inp).toBe(Number(amountIn))
  })

  it(`should calc out by in ${KHYPE.symbol} -> ${LHYPE.symbol}`, () => {
    const amountIn = 10 ** 18
    const expectedAmountOut = BigInt('990413960464225323')
    const value = kHypePool.calcOutByIn(amountIn, true)
    expect(value.out).toBe(Number(expectedAmountOut))
  })

  it(`should calc in by out ${LHYPE.symbol} -> ${KHYPE.symbol}`, () => {
    const amountOut = BigInt('990413960464225323')
    const amountIn = 10 ** 18
    const value = kHypePool.calcInByOut(Number(amountOut), true)
    expect(value.inp).toBe(Number(amountIn))
  })

  it('should serialize and deserialize correctly', () => {
    const result = testPoolSerializationRoundTrip(wHypePool, LHypeRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
