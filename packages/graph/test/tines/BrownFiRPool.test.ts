import { type Address, zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { BrownFiRPool } from '../../src/tines'

const tokenBase = (name: string, address: Address, decimals: number) => ({
  address: address,
  decimals,
  chainId: 80084,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('BrownFiRPool', () => {
  let pool: BrownFiRPool

  beforeEach(() => {
    // Approx Block: Bera
    4953450

    pool = new BrownFiRPool(
      80094,
      zeroAddress,
      '0x603D6a4E61417283eC0096921D2bDf1B57F122a3',
      tokenBase('t1', zeroAddress, 18),
      tokenBase('t2', zeroAddress, 18),

      1055828867368926655675n,
      9907809430771872478845n,
      340282366920938463463374607431768211n,
      15, // 0.25% fee
      397413738n,
      0n,
      1n,
      '0x',
      ['0x'],
    )
  })

  it('should calcInByOut token0->token1', () => {
    const value = pool.calcInByOut(10e18, true)
    expect(value.inp).toBe(Number(2520050678424269300n))
  })

  it('should calcInByOut token1->token0', () => {
    const value = pool.calcInByOut(10e18, false)
    expect(value.inp).toBe(Number(39801265986551600000n))
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcOutByIn(1e18, true)
    expect(value.out).toBe(Number(3968175377770573000n))
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pool.calcOutByIn(10e18, false)
    expect(value.out).toBe(Number(2512491924321416700n))
  })

  it('should calcOutByInReal asset->vault', () => {
    const value = pool.calcOutByInReal(10e18, true)
    expect(value).toBe(Number(39681681835039600000n))
  })

  it('should calcOutByInReal vault->asset', () => {
    const value = pool.calcOutByInReal(10e18, false)
    expect(value).toBe(Number(2512491924321416700n))
  })

  it('should calcCurrentPriceWithoutFee token0->token1', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(3.97413738)
  })

  it('should calcCurrentPriceWithoutFee token1->token0', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(0.2516269329370793)
  })
  it('checks value within 0.01% margin', () => {
    const expectedValue = 1015402446779133606599324443226553370277n
    const value = pool.fetchOraclePrice(BigInt(298279311), 8, 1n, 0n)

    const lowerBound = (expectedValue * 999n) / 1000n
    const upperBound = (expectedValue * 1001n) / 1000n

    expect(value).toBeGreaterThanOrEqual(lowerBound)
    expect(value).toBeLessThanOrEqual(upperBound)
  })
})
