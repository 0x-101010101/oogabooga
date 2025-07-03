import { type Address, zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { ValantisRPool } from '../../src/tines'

const tokenBase = (name: string, address: Address, decimals: number) => ({
  address: address,
  decimals,
  chainId: 999,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('ValantisRPool', () => {
  let pool: ValantisRPool

  beforeEach(() => {
    // Approx Block: Bera
    4953450

    pool = new ValantisRPool(
      zeroAddress,
      tokenBase('t1', '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1', 6),
      tokenBase('t2', '0x5555555555555555555555555555555555555555', 18),

      447314014742605162389413n,
      289095686554537166238501n,
      383971796742186704060975n, // 0.15% fee
      10000000000000000000000n,
      674668323399406364856682n,
    )
  })

  it('should calculate correct swapFee in Bips token0', () => {
    const value = pool.getSwapFeeInBips(BigInt(1e18), pool.token0.address)
    expect(value).toBe(1n)
  })

  it('should calculate correct swapFee in Bips token1', () => {
    const value = pool.getSwapFeeInBips(BigInt(1e18), pool.token1.address)
    expect(value).toBe(0n)
  })

  it('should calculate correct swapFee token1', () => {
    const fee = pool.calculateAmountOutAfterFee(BigInt(1e18), false)
    expect(fee).toBe(1e18)
  })

  it('should calculate correct swapFee token0', () => {
    const fee = pool.calculateAmountOutAfterFee(BigInt(1e18), true)
    expect(fee).toBe(999900009999000000)
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcOutByIn(1e18, true)
    expect(value.out).toBe(999900009999000000)
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pool.calcOutByIn(1e18, false)
    expect(value.out).toBe(1e18)
  })

  it('should calcInByOut token0->token1', () => {
    const value = pool.calcInByOut(1e18, true)
    expect(value.inp).toBe(1e18)
  })

  it('should calcInByOut token1->token0', () => {
    const value = pool.calcInByOut(1e18, false)
    expect(value.inp).toBe(999900009999000000)
  })
})
