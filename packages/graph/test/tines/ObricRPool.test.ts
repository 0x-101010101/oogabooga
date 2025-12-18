import { zeroAddress } from 'viem'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ObricRPool } from '../../src/tines'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('ObricRPool', () => {
  let pool: ObricRPool

  beforeEach(() => {
    // Approx Block: Bera 3998511
    // cast call 0x01cfB6BFD0a3D8953F398D19d10761736dFa5256 "getState()((uint8, uint8, uint256, uint256, uint256, uint256, uint64, uint256, uint256, bool, int256))" --block 3998511

    // Override current time
    vi.setSystemTime(new Date(1745239267 * 1000))

    pool = new ObricRPool({
      address: '0x01cfB6BFD0a3D8953F398D19d10761736dFa5256',
      token0: tokenBase('token0'),
      token1: tokenBase('token1'),
      reserve0: 2500003250295072727081n,
      reserve1: 9999990302n,
      xK: 1250000003250295072727081n,
      k: 5469062500000000000000000000000000000n,
      feeMillionth: 800,
      multMaxAge: 120,
      multUpdateTime: 1745239233,
      isLocked: 0,
    })
  })

  it('should calcOutByIn x -> y', () => {
    const value = pool.calcOutByIn(Number(1000000000000000000n), true)
    expect(value.out).toBe(3497397)
  })

  it('should calcOutByIn y -> x', () => {
    const value = pool.calcOutByIn(1e6, false)
    expect(value.out).toBe(Number(285469247431213671n))
  })

  it('should calcOutByInReal x -> y', () => {
    const value = pool.calcOutByInReal(Number(1000000000000000000n), true)
    expect(value).toBe(3497397)
  })

  it('should calcOutByInReal y -> x', () => {
    const value = pool.calcOutByInReal(1e6, false)
    expect(value).toBe(Number(285469247431213671n))
  })

  it('should calcInByOut x->y', () => {
    const value = pool.calcInByOut(3497397, true)
    // due to small rounding errors
    expect(value.inp).toBe(Number(1000000038733978200n))
  })

  it('should calcInByOut y->x', () => {
    const value = pool.calcInByOut(Number(285469247431213671n), false)
    // due to small rounding errors
    expect(value.inp).toBe(Number(1e6 - 1))
  })

  it('should calcCurrentPriceWithoutFee x->y', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(3.5001999817973078e-12)
  })

  it('should calcCurrentPriceWithoutFee y->x', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(285697961602.32904)
  })

  it('should serialize and deserialize correctly', () => {
    const result = testPoolSerializationRoundTrip(pool, ObricRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
