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
      tokenBase('t1', zeroAddress, 6),
      tokenBase('t2', zeroAddress, 18),

      239221116n,
      3520660480377127803146n,
      340282366920938463463374607431768211n,
      15, // 0.15% fee
      351350604n,
      12n,
      0n,
      '0x',
      ['0x'],
    )
  })

  it('should calcInByOut token0->token1', () => {
    const value = pool.calcOutByIn(1e6, true)
    expect(value.out).toBe(Number(284189054542503580))
  })

  it('should calcInByOut token1->token0', () => {
    const value = pool.calcOutByIn(1e18, false)
    expect(value.out).toBe(Number(3508210))
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcInByOut(285044367027082660, true)
    expect(value.inp).toBe(Number(1003010))
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pool.calcInByOut(38425889, false)
    console.log(value)
    expect(value.inp).toBe(Number(10954102093655826000))
  })

  it('should calcCurrentPriceWithoutFee token0->token1', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(284615990015.4889)
  })

  it('should calcCurrentPriceWithoutFee token1->token0', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(3.51350604e-12)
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
