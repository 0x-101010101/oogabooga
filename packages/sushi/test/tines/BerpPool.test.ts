import { beforeEach, describe, expect, it } from 'vitest'
import type { Assertion, AsymmetricMatchersContaining } from 'vitest'
import { BerpRPool } from '../../src/tines/index'

const HoneyToken = {
  name: 'Honey',
  symbol: 'HONEY',
  address: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
  decimals: 18,
  chainId: 80084,
  tokenId: '80084_0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
}

const bHoneyToken = {
  name: 'bHoney',
  symbol: 'bHONEY',
  address: '0x1306D3c36eC7E38dd2c128fBe3097C2C2449af64',
  decimals: 18,
  chainId: 80084,
  tokenId: '80084_0x1306D3c36eC7E38dd2c128fBe3097C2C2449af64',
}

let availableToMint: bigint
let shareToAssetsPrice: bigint

interface CustomMatchers<R = unknown> {
  compareIntPrecision: (
    received: number,
    expected: number,
    precisionDigit: number,
  ) => R
}

declare module 'vitest' {
  interface Assertion<T = any> extends CustomMatchers<T> {}
  interface AsymmetricMatchersContaining extends CustomMatchers {}
}

describe('BerpRPool', () => {
  let pool: BerpRPool

  beforeEach(() => {
    availableToMint = 100000n
    shareToAssetsPrice = 986173311874961399n

    pool = new BerpRPool(
      '0x1306D3c36eC7E38dd2c128fBe3097C2C2449af64',
      HoneyToken,
      bHoneyToken,
      availableToMint,
      shareToAssetsPrice,
    )
  })

  expect.extend({
    compareIntPrecision(
      received: number,
      expected: number,
      precisionDigit: number,
    ) {
      const { isNot } = this
      return {
        pass: Math.abs(received - expected) < 10 ** precisionDigit,
        message: () => `${received} is${isNot ? ' not' : ''} foo`,
      }
    },
  })

  it('should have available to mint and share to asset price value', () => {
    expect(pool).toBeDefined()
    expect(pool.availableToMint).toBe(availableToMint)
    expect(pool.shareToAssetsPrice).toBe(shareToAssetsPrice)
  })

  it('should calc out by in', () => {
    const value = pool.calcOutByIn(100, true)
    expect(value.out).toBe(101.40205458397071)
  })

  it('should calcOutByIn real params', () => {
    // biome-ignore lint/correctness/noPrecisionLoss: <explanation>
    const amountIn = 1013157730549498240
    // biome-ignore lint/correctness/noPrecisionLoss: <explanation>
    const expectedAmountOut = 1026488477747857389

    pool.updateShareToAssetsPrice(987013251987389904n)
    pool.updateAvailableToMint((BigInt(amountIn) * BigInt(130)) / BigInt(100))

    const value = pool.calcOutByIn(amountIn, true)
    expect.compareIntPrecision(value.out, expectedAmountOut, 3)
  })

  it('should calcInByOut real params', () => {
    // biome-ignore lint/correctness/noPrecisionLoss: <explanation>
    const amountOut = 1026488477747857389
    // biome-ignore lint/correctness/noPrecisionLoss: <explanation>
    const expectedAmountIn = 1013157730549498240

    pool.updateShareToAssetsPrice(987013251987389904n)
    pool.updateAvailableToMint(
      (BigInt(expectedAmountIn) * BigInt(130)) / BigInt(100),
    )

    const value = pool.calcInByOut(amountOut, true)
    expect.compareIntPrecision(value.inp, expectedAmountIn, 3)
  })

  it('should calc current price without fee', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(1.014020545839707)
  })

  it('should calc out by in real', () => {
    const value = pool.calcOutByInReal(100, true)
    expect(value).toBe(101)
  })

  it('should calc throw error if amount is greater than 80% of available to mint', () => {
    expect(() => pool.calcOutByIn(100001, true)).toThrowError()
  })

  it('should calc throw error if direction is oneToZero', () => {
    expect(() => pool.calcOutByIn(100001, false)).toThrowError()
  })
})
