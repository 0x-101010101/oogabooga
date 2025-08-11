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

const FEE_STEPS_BITWISE = [
  1, 1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 5, 6, 6, 7, 7, 8, 9, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 13, 16, 20, 23, 26, 30, 33,
  37, 40, 43, 47, 50, 53, 57, 60, 64, 67, 70, 74, 77, 80, 84, 87, 91, 94, 97,
  101, 104, 108, 111, 114, 118, 121, 124, 128, 131, 135, 138, 141, 145, 148,
  151, 155, 158, 162, 165, 168, 172, 175, 178, 182, 185, 189, 192, 195, 199,
  202, 206, 209, 212, 216, 219, 222, 226, 229, 233, 236, 239, 243, 246, 249,
  253, 256, 260, 263, 266, 270, 273, 276, 280, 283, 287, 290, 293, 297, 300,
  304, 307, 310, 314, 317, 320, 324, 327, 331, 334, 337, 341, 344, 347, 351,
  354, 358, 361, 364, 368, 371, 374, 378, 381, 385, 388, 391, 395, 398, 402,
  405, 408, 412, 415, 418, 422, 425, 429, 432, 435, 439, 442, 445, 449, 452,
  456, 459, 462, 466, 469, 472, 476, 479, 483, 486, 489, 493, 496,
] as const

describe('ValantisRPool STHYpe', () => {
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
      true,
      26549645766895830000000000n,
      108236862929146903603235n,
      0n,
      25041092325259100000000n,
      26429040850893150875472393n,
      FEE_STEPS_BITWISE,
    )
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

describe('ValantisRPool KHype', () => {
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
      false,
      26549645766895830000000000n,
      108236862929146903603235n,
      0n,
      25041092325259100000000n,
      26429040850893150875472393n,
      FEE_STEPS_BITWISE,
    )
  })

  it('should calculate correct swapFee token0', () => {
    const fee = pool.calculateAmountOutAfterFee(BigInt(1e18), false)
    expect(fee).toBe(999900009999000000)
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcOutByIn(1e18, true)
    expect(value.out).toBe(1001315324503576200)
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pool.calcOutByIn(1e18, false)
    expect(value.out).toBe(999900009999000000)
  })

  it('should calcInByOut token0->token1', () => {
    const value = pool.calcInByOut(1e18, true)
    expect(value.inp).toBe(1001315324503576200)
  })

  it('should calcInByOut token1->token0', () => {
    const value = pool.calcInByOut(1e18, false)
    expect(value.inp).toBe(999900009999000000)
  })
})
