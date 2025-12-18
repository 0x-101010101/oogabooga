import { zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { ERC4626RPool, ERC4626SupportedDirection } from '../../src/tines'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('ERC4626RPool', () => {
  let pool: ERC4626RPool

  beforeEach(() => {
    // Block: bArtio 7443625
    pool = new ERC4626RPool({
      address: zeroAddress,
      token0: tokenBase('asset'),
      token1: tokenBase('vault'),
      reserve0: 51153533855475384211337707n,
      reserve1: 51149269652202087254527162n,
      swapGasCostBuy: 80_000,
      swapGasCostSell: 80_000,
      supportedDirection: ERC4626SupportedDirection.BOTH,
    })
  })

  it('should calcOutByIn asset->vault', () => {
    const value = pool.calcOutByIn(10e18, true)
    expect(value.out).toBe(Number(9999166391263339761n))
  })

  it('should calcOutByIn vault->asset', () => {
    const value = pool.calcOutByIn(10e18, false)
    expect(value.out).toBe(Number(10000833678232806081n))
  })

  it('should calcOutByInReal asset->vault', () => {
    const value = pool.calcOutByInReal(10e18, true)
    expect(value).toBe(Number(9999166391263339761n))
  })

  it('should calcOutByInReal vault->asset', () => {
    const value = pool.calcOutByInReal(10e18, false)
    expect(value).toBe(Number(10000833678232806081n))
  })

  it('should calcInByOut vault->asset', () => {
    const value = pool.calcInByOut(1e18, true)
    expect(value.inp).toBe(Number(1000083367823280609n))
  })

  it('should calcInByOut asset->vault', () => {
    const value = pool.calcInByOut(1e18, false)
    expect(value.inp).toBe(Number(999916639126333977n))
  })

  it('should calcCurrentPriceWithoutFee asset->vault', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(0.999916639126334)
  })

  it('should calcCurrentPriceWithoutFee vault->asset', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(1.0000833678232806)
  })

  it('should serialize and deserialize correctly', () => {
    const result = testPoolSerializationRoundTrip(pool, ERC4626RPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
