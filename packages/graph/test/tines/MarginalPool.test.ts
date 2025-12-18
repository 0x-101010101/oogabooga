import { beforeEach, describe, expect, it } from 'vitest'
import type { RToken } from '../../src/tines'
import { MarginalRPool } from '../../src/tines/MarginalPool'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const BeraticToken: RToken = {
  name: 'BEARTIC',
  symbol: 'BEARTIC',
  address: '0x1E94a8ceE3E5bD97e0cD933B8F8537fC3Db4FcE7',
  decimals: 18,
  chainId: 80094,
  tokenId: '80094_0x1E94a8ceE3E5bD97e0cD933B8F8537fC3Db4FcE7',
}

const WberaToken: RToken = {
  name: 'WBERA',
  symbol: 'WBERA',
  address: '0x7507c1dc16935B82698e4C63f2746A2fCf994dF8',
  decimals: 18,
  chainId: 80094,
  tokenId: '80094_0x7507c1dc16935B82698e4C63f2746A2fCf994dF8',
}

const TEST_POOL_ADDRESS = '0xf4E419796353E1f97b4E8d7279Cf8C353bB5A78a' // (BEARTIC/WBERA 5x on 1%)

interface CustomMatchers<R = unknown> {
  compareIntPrecision: (
    received: number,
    expected: number,
    precisionDigit: number,
  ) => R
}

declare module 'vitest' {
  interface Assertion<T> extends CustomMatchers<T> {}
  interface AsymmetricMatchersContaining extends CustomMatchers {}
}

/*
 * The data within this test is obtained by running
 * forge script script/utils/MarginalPool.test.s.sol
 * */
describe('MarginalPool', () => {
  let pool: MarginalRPool

  beforeEach(() => {
    pool = new MarginalRPool({
      address: TEST_POOL_ADDRESS,
      token0: BeraticToken,
      token1: WberaToken,
      liquidity: BigInt('95456598164035817714'),
      sqrtPriceX96: BigInt('82998650236843728394747924'),
    })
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

  it(`should calc out by in ${BeraticToken.symbol} -> ${WberaToken.symbol}`, () => {
    const amountIn = 1000000000000000
    const expectedAmountOut = 1096347865
    const value = pool.calcOutByIn(amountIn, true)
    expect(value.out).toBe(expectedAmountOut)
  })

  it(`should calc out by in ${WberaToken.symbol} -> ${BeraticToken.symbol}`, () => {
    const amountIn = 10000000
    const expectedAmountOut = 9102959200019
    const value = pool.calcOutByIn(amountIn, false)
    expect(value.out).toBe(expectedAmountOut)
  })

  it(`should calc out by in real ${BeraticToken.symbol} -> ${WberaToken.symbol}`, () => {
    const amountIn = 100000000000000
    const expectedAmountOut = 109634787
    const value = pool.calcOutByInReal(amountIn, true)
    expect(value).toBe(expectedAmountOut)
  })

  it(`should calc out by in real ${WberaToken.symbol} -> ${BeraticToken.symbol}`, () => {
    const amountIn = 10000000
    const expectedAmountOut = 9102959200019
    const value = pool.calcOutByInReal(amountIn, false)
    expect(value).toBe(expectedAmountOut)
  })

  it(`should calc in by out ${BeraticToken.symbol} -> ${WberaToken.symbol}`, () => {
    const amountOut = 10000000
    const amountIn = 9121192465576
    const value = pool.calcInByOut(amountOut, true)
    expect.compareIntPrecision(value.inp, amountIn, 1)
  })

  it(`should calc in by out ${WberaToken.symbol} -> ${BeraticToken.symbol}`, () => {
    const amountOut = 1000000000000
    const amountIn = 1098543
    const value = pool.calcInByOut(amountOut, false)
    expect.compareIntPrecision(value.inp, amountIn, 1)
  })

  it('should calc current price without fee', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(911207.1272200211)
  })

  it('should serialize and deserialize correctly', () => {
    const result = testPoolSerializationRoundTrip(pool, MarginalRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
