import { beforeEach, describe, expect, it } from 'vitest'
import LowLiquidityError from '../../src/error/LowLiquidityError'
import InsufficientSwapAmount from '../../src/error/LowSwapAmount'
import { PandaRPool } from '../../src/tines'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

describe('PandaRPool', () => {
  let pool: PandaRPool

  beforeEach(() => {
    // Block number: 7920603
    pool = new PandaRPool({
      address: '0x6C3A6d84699124AcC5166240E0d69F51C31c4Ec7',
      token0: {
        address: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
        decimals: 18,
        chainId: 80094,
        tokenId: '80094_0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
        name: 'honey',
        symbol: 'HONEY',
      },
      token1: {
        address: '0x6C3A6d84699124AcC5166240E0d69F51C31c4Ec7',
        decimals: 18,
        chainId: 80094,
        tokenId: '80094_0x6C3A6d84699124AcC5166240E0d69F51C31c4Ec7',
        name: 'BEK',
        symbol: 'BEK',
      },
      reserve0: 2752110912675373607312n,
      reserve1: 371732271198966820730225995n,
      buyFee: 0,
      sellFee: 0.02,
      liquidity: 1989078349454595459578094802252350194247962n,
      sqrtPa: 1870828693386970n,
      sqrtPb: 8306623862918074n,
      minTradeSize: 100000000000000000n,
      totalRaise: 12801300833238786711311n,
    })
  })

  it('should calcOutByIn HONEY -> BEK', () => {
    const value = pool.calcOutByIn(1e18, true)
    expect(value.out).toBe(Number('94401833268774793226033'))
  })

  it('throw InsufficientSwapAmount on calcOutByIn HONEY -> BEK', () => {
    expect(() => pool.calcOutByIn(1e15, true)).toThrowError(
      InsufficientSwapAmount,
    )
  })

  it('throw LowLiquidityError on calcOutByIn HONEY -> BEK', () => {
    expect(() => pool.calcOutByIn(1e23, true)).toThrowError(LowLiquidityError)
  })

  it('should calcOutByIn BEK -> HONEY', () => {
    const amountIn = Number(10000000000000000000000n)
    const value = pool.calcOutByIn(amountIn, false)
    expect(value.out).toBeCloseTo(Number('103793810735436679'), -7)
  })

  it('throw InsufficientSwapAmount on calcOutByIn BEK -> HONEY', () => {
    expect(() => pool.calcOutByIn(1e15, false)).toThrowError(
      InsufficientSwapAmount,
    )
  })

  // Unable to hit in
  // it('throw LowLiquidityError on calcOutByIn BEK -> HONEY', () => {
  //   expect(() => pool.calcOutByIn(1e28, false)).toThrowError(LowLiquidityError)
  // })

  it('should calcInByOut HONEY -> BEK', () => {
    const amountIn = Number(10000000000000000000000n)
    const value = pool.calcInByOut(amountIn, true)
    expect(value.inp).toBeCloseTo(Number('105915517598483008'), -7)
  })

  it('throw InsufficientSwapAmount should calcInByOut HONEY -> BEK', () => {
    expect(() => pool.calcInByOut(1e20, true)).toThrowError(
      InsufficientSwapAmount,
    )
  })

  it('throw LowLiquidityError should calcInByOut HONEY -> BEK', () => {
    expect(() => pool.calcInByOut(1e27, true)).toThrowError(LowLiquidityError)
  })

  it('should calcInByOut BEK -> HONEY', () => {
    const amountIn = Number(1000000000000000000n)
    const value = pool.calcInByOut(amountIn, false)
    expect(value.inp).toBeCloseTo(Number('96358471320393359804728'), -7)
  })

  it('throw InsufficientSwapAmount should calcInByOut BEK -> HONEY', () => {
    expect(() => pool.calcInByOut(1e15, false)).toThrowError(
      InsufficientSwapAmount,
    )
  })

  it('throw LowLiquidityError should calcInByOut BEK -> HONEY', () => {
    expect(() => pool.calcInByOut(1e27, false)).toThrowError(LowLiquidityError)
  })

  it('should calc current price without fee', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(94416.41645079137)
  })

  it('should calc current price without fee', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(0.000010591378465642014)
  })

  it('should serialize and deserialize correctly', () => {
    const result = testPoolSerializationRoundTrip(pool, PandaRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
