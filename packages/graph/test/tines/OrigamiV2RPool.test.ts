import { zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { OrigamiV2RPool } from '../../src/tines'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('OrigamiV2RPool', () => {
  let pool: OrigamiV2RPool

  beforeEach(() => {
    // Block: Bera 258881
    pool = new OrigamiV2RPool({
      token0: tokenBase('asset'),
      token1: tokenBase('vault'),
      reserve0: 685155644588977594297806n,
      reserve1: 682769218854460430663599n,
      withdrawFee: 0,
    })
  })

  it('should calcOutByIn asset->vault', () => {
    const value = pool.calcOutByIn(10e18, true)
    expect(value.out).toBe(Number(9965169582220273878n))
  })

  it('should calcOutByIn vault->asset', () => {
    const value = pool.calcOutByIn(10e18, false)
    expect(value.out).toBe(Number(10034952157604894250n))
  })

  it('should calcOutByInReal asset->vault', () => {
    const value = pool.calcOutByInReal(10e18, true)
    expect(value).toBe(Number(9965169582220273878n))
  })

  it('should calcOutByInReal vault->asset', () => {
    const value = pool.calcOutByInReal(10e18, false)
    expect(value).toBe(Number(10034952157604894250n))
  })

  it('should calcInByOut vault->asset', () => {
    const value = pool.calcInByOut(1e18, true)
    expect(value.inp).toBe(Number(1003495215760489426n))
  })

  it('should calcInByOut asset->vault', () => {
    const value = pool.calcInByOut(1e18, false)
    expect(value.inp).toBe(Number(996516958222027388n))
  })

  it('should calcCurrentPriceWithoutFee asset->vault', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(0.9965169582220275)
  })

  it('should calcCurrentPriceWithoutFee vault->asset', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(1.0034952157604893)
  })

  it('should serialize and deserialize correctly', () => {
    const result = testPoolSerializationRoundTrip(pool, OrigamiV2RPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
